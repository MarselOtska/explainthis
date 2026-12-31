import { Injectable, Inject } from "@nestjs/common";
import type { Booking } from "./booking.controller.ts";
import { AvailabilityService } from "./availability.service.ts";
import { PricingService } from "./pricing.service.ts";
import { BookingRepository } from "./booking.repository.ts";
import { NotificationService } from "./notification.service.ts";
@Injectable()
export class BookingService {
  constructor(
    @Inject(AvailabilityService) private availability: AvailabilityService,
    @Inject(PricingService) private pricing: PricingService,
    @Inject(BookingRepository) private repository: BookingRepository,
    @Inject(NotificationService) private events: NotificationService,
  ) {}
  async reserve(input: Booking) {
    this.availability.checkAvailability(input.room);
    const total = this.pricing.calculatePrice(input.nights);
    const booking = await this.repository.save({ ...input, total });
    this.events.publish(booking.room);
    return booking;
  }
}
