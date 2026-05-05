import type { Reservation, ReservationStatus } from "../types";

const API_URL = import.meta.env.VITE_API_URL as string;

export async function fetchReservations(
  venueId: string,
  date: string,
  token: string
): Promise<Reservation[]> {
  const res = await fetch(
    `${API_URL}/api/v1/rp/reservations?date=${date}&token=${token}&venue_id=${venueId}`
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err);
  }
  return res.json();
}

export async function patchReservation(
  id: string,
  status: ReservationStatus,
  token: string
): Promise<Reservation> {
  const res = await fetch(`${API_URL}/api/v1/rp/reservations/${id}?token=${token}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err);
  }
  return res.json();
}
