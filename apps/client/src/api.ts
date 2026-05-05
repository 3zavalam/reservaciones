import type { Table, ReservationPayload, ReservationResult } from "./types"

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1"

export async function fetchTables(venueId: string, date: string): Promise<Table[]> {
  const res = await fetch(`${API_BASE}/venues/${venueId}/tables?date=${date}`)
  if (!res.ok) throw new Error("Error al cargar las mesas")
  return res.json()
}

export async function createReservation(payload: ReservationPayload): Promise<ReservationResult> {
  const res = await fetch(`${API_BASE}/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  if (res.status === 409) {
    throw new Error("MESA_NO_DISPONIBLE")
  }
  if (!res.ok) {
    throw new Error("ERROR_GENERICO")
  }
  return res.json()
}
