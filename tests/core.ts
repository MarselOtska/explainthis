import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../packages/analyzer/index.ts";
import { AppModule } from "../examples/nestjs-booking/main.ts";
import { NestFactory } from "@nestjs/core";
import { BookingHandler } from "../examples/nestjs-booking/notification.service.ts";
test("recursive, generic, arrow, unresolved and import", () => {
  const r = analyze({
    "a.ts": "import { x } from './b'; function f<T>(){ f(); x() }",
    "b.js": "export const x=()=>missing()",
  });
  assert.deepEqual(
    r.edges.map((e) => [e.call, Boolean(e.to)]),
    [
      ["f", true],
      ["x", true],
      ["missing", false],
    ],
  );
  assert.equal(r.imports[0].target, "./b");
});
test("real HTTP status and notification", async () => {
  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    await app.listen(0, "127.0.0.1");
    for (const [room, status] of [
      ["101", 201],
      ["204", 409],
      ["503", 503],
      ["", 400],
    ]) {
      const res = await fetch((await app.getUrl()) + "/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ room, nights: 2 }),
      });
      assert.equal(res.status, status);
      if (status === 201) assert.equal((await res.json()).booking.total, 240);
    }
    assert.deepEqual(app.get(BookingHandler).delivered, ["101"]);
  } finally {
    await app.close();
  }
});
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
test("CLI excludes ignored files, secrets and links without evaluating input", () => {
  const root = fs.mkdtempSync(path.join(tmpdir(), "explain-"));
  try {
    for (const f of ["secret.ts", "skip.js", "ok.ts"])
      fs.writeFileSync(
        path.join(root, f),
        'throw Error("never execute"); function found(){}',
      );
    fs.writeFileSync(path.join(root, ".gitignore"), "skip.js");
    if (process.platform !== "win32")
      fs.symlinkSync(path.join(root, "secret.ts"), path.join(root, "link.ts"));
    const r = JSON.parse(
      execFileSync(process.execPath, ["apps/cli/index.js", root, "--json"], {
        encoding: "utf8",
      }),
    );
    assert.deepEqual(Object.keys(r.files), ["ok.ts"]);
    assert.equal(r.symbols[0].name, "found");
  } finally {
    fs.rmSync(root, { recursive: true });
  }
});
