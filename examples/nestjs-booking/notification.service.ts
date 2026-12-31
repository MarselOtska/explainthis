import { Injectable, Inject } from "@nestjs/common";
@Injectable()
export class BookingHandler {
  delivered: string[] = [];
  notify(room: string) {
    this.delivered.push(room);
  }
}
@Injectable()
export class NotificationService {
  constructor(@Inject(BookingHandler) private handler: BookingHandler) {}
  publish(room: string) {
    queueMicrotask(() => this.handler.notify(room));
  }
}
