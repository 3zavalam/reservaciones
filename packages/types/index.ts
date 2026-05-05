// Reservation status — superset (includes all possible statuses across all apps)
export type ReservationStatus = "pending" | "arrived" | "no_show" | "cancelled";

// Color mapping by table_type — superset from admin (5 types)
export const TYPE_COLORS: Record<string, string> = {
  VIP: "#ec4899",
  Mezzanine: "#3b82f6",
  "Dance Floor": "#22c55e",
  "Standing VIP": "#f97316",
  "2004 Suite": "#eab308",
};

export const DEFAULT_COLOR = "#a855f7";

// Spanish status labels — superset (all 4 statuses)
export const STATUS_LABEL: Record<string, string> = {
  pending: "Reservado",
  arrived: "Llegó",
  no_show: "No Show",
  cancelled: "Cancelada",
};
