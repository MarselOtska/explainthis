import "reflect-metadata";
import { AsyncLocalStorage } from "node:async_hooks";
import { writeFileSync } from "node:fs";
import { NestFactory } from "@nestjs/core";
import {
  BasicTracerProvider,
  SimpleSpanProcessor,
  InMemorySpanExporter,
} from "@opentelemetry/sdk-trace-base";
import {
  ROOT_CONTEXT,
  trace,
  SpanStatusCode,
  type Context,
} from "@opentelemetry/api";
import { AppModule } from "../examples/nestjs-booking/main.ts";
import { BookingController } from "../examples/nestjs-booking/booking.controller.ts";
import { BookingService } from "../examples/nestjs-booking/booking.service.ts";
import {
  BookingRepository,
  DatabaseAdapter,
} from "../examples/nestjs-booking/booking.repository.ts";
import { PricingService } from "../examples/nestjs-booking/pricing.service.ts";
import { AvailabilityService } from "../examples/nestjs-booking/availability.service.ts";
import {
  BookingHandler,
  NotificationService,
} from "../examples/nestjs-booking/notification.service.ts";
const exporter = new InMemorySpanExporter();
const provider = new BasicTracerProvider({
  spanProcessors: [new SimpleSpanProcessor(exporter)],
});
const tracer = provider.getTracer("explainthis");
const origin = BigInt(Date.now()) * 1000000n - process.hrtime.bigint();
function now(): [number, number] {
  const ns = origin + process.hrtime.bigint();
  return [Number(ns / 1000000000n), Number(ns % 1000000000n)];
}
const local = new AsyncLocalStorage<Context>();
function observe<T>(name: string, run: () => T): T {
  const parent = local.getStore() ?? ROOT_CONTEXT;
  const span = tracer.startSpan(name, { startTime: now() }, parent);
  function fail(err: unknown): never {
    span.setStatus({ code: SpanStatusCode.ERROR });
    span.end(now());
    throw err;
  }
  try {
    const value = local.run(trace.setSpan(parent, span), run);
    if (value instanceof Promise)
      return value.then((v) => {
        span.end(now());
        return v;
      }, fail) as T;
    span.end(now());
    return value;
  } catch (err) {
    return fail(err);
  }
}
const app = await NestFactory.create(AppModule, {
  logger: false,
  abortOnError: false,
});
try {
  for (const type of [
    BookingController,
    BookingService,
    BookingRepository,
    DatabaseAdapter,
    PricingService,
    AvailabilityService,
    BookingHandler,
    NotificationService,
  ]) {
    const instance: any = app.get(type as any);
    for (const key of Object.getOwnPropertyNames(type.prototype).filter(
      (x) => x !== "constructor",
    )) {
      const original = instance[key];
      const wrapped = (...args: unknown[]) =>
        observe(type.name + "." + key, () => original.apply(instance, args));
      for (const m of Reflect.getMetadataKeys(original))
        Reflect.defineMetadata(m, Reflect.getMetadata(m, original), wrapped);
      instance[key] = wrapped;
    }
  }
  app.use((_req: unknown, res: any, next: () => void) => {
    const span = tracer.startSpan("POST /bookings", { startTime: now() });
    res.once("finish", () => {
      if (res.statusCode >= 400) span.setStatus({ code: SpanStatusCode.ERROR });
      span.end(now());
    });
    local.run(trace.setSpan(ROOT_CONTEXT, span), next);
  });
  await app.listen(0, "127.0.0.1");
  for (const [room, status] of [
    ["101", 201],
    ["204", 409],
    ["503", 503],
  ]) {
    const res = await fetch((await app.getUrl()) + "/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room, nights: 2 }),
    });
    await res.text();
    if (res.status !== status) throw Error("Unexpected HTTP " + res.status);
  }
  await provider.forceFlush();
  const ns = ([s, n]: number[]) =>
    (BigInt(s) * 1000000000n + BigInt(n)).toString();
  const spans = exporter
    .getFinishedSpans()
    .map((s) => ({
      spanId: s.spanContext().spanId,
      traceId: s.spanContext().traceId,
      name: s.name,
      parentSpanId: s.parentSpanContext?.spanId,
      startTimeUnixNano: ns(s.startTime),
      endTimeUnixNano: ns(s.endTime),
      status: s.status,
    }));
  writeFileSync(
    "apps/web/recording.json",
    JSON.stringify({ resourceSpans: [{ scopeSpans: [{ spans }] }] }, null, 2),
  );
  console.log(spans.length, "recorded spans");
} finally {
  await app.close();
  await provider.shutdown();
}
