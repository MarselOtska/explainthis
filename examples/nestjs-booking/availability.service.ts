import { Injectable, ConflictException } from "@nestjs/common";
@Injectable()
export class AvailabilityService {
  checkAvailability(room: string) {
    if (room === "204") throw new ConflictException("Room unavailable");
    return true;
  }
}
