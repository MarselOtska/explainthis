import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { BookingController } from "./booking.controller.ts";
import { BookingService } from "./booking.service.ts";
import { AvailabilityService } from "./availability.service.ts";
import { PricingService } from "./pricing.service.ts";
import { BookingRepository, DatabaseAdapter } from "./booking.repository.ts";
import { NotificationService, BookingHandler } from "./notification.service.ts";
@Module({
  controllers: [BookingController],
  providers: [
    BookingService,
    AvailabilityService,
    PricingService,
    BookingRepository,
    DatabaseAdapter,
    NotificationService,
    BookingHandler,
  ],
})
export class AppModule {}
if (process.argv[1]?.endsWith("main.ts"))
  NestFactory.create(AppModule).then((app) => app.listen(3001, "127.0.0.1"));
