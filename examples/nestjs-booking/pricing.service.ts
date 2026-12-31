import { Injectable } from "@nestjs/common";
@Injectable()
export class PricingService {
  calculatePrice(nights: number) {
    const rate = 120;
    return nights * rate;
  }
}
