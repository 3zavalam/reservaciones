export type { ReservationStatus } from "@antros/types";

export interface Reservation {
  id: string;
  confirmation_code: string;
  customer_name: string;
  occupants: number;
  tables: { table_type: string } | null;
  status: ReservationStatus;
  business_date: string;
}
