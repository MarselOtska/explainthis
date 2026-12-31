import {
  Body,
  Controller,
  Inject,
  Post,
  BadRequestException,
} from "@nestjs/common";
import { BookingService } from "./booking.service.ts";
export type Booking = { room: string; nights: number };

@Controller("bookings")
export class BookingController {
  constructor(@Inject(BookingService) private service: BookingService) {}
  @Post()
  async createBooking(@Body() input: Booking) {
    validateBooking(input);
    const result = await this.service.reserve(input);
    return respond(result);
  }
}
export function validateBooking(input: Booking) {
  if (
    !input ||
    typeof input.room !== "string" ||
    !input.room.trim() ||
    !Number.isSafeInteger(input.nights) ||
    input.nights < 1 ||
    input.nights > 30
  )
    throw new BadRequestException("Invalid booking");
}
export function respond(booking: Booking & { total: number }) {
  return { status: "confirmed", booking };
}
