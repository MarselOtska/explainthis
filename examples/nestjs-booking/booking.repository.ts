import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { Booking } from "./booking.controller.ts";
type Row = Booking & { total: number };
@Injectable()
export class DatabaseAdapter {
  rows: Row[] = [];
  async insert(row: Row) {
    if (row.room === "503")
      throw new ServiceUnavailableException("Database offline");
    this.rows.push(row);
    return row;
  }
}
@Injectable()
export class BookingRepository {
  constructor(@Inject(DatabaseAdapter) private db: DatabaseAdapter) {}
  async save(row: Row) {
    return this.db.insert(row);
  }
}
