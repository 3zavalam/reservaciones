from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from datetime import date

from app.database import supabase
from app.dependencies import require_rp_token

router = APIRouter()


class ReservationStatusUpdate(BaseModel):
    status: str  # "arrived" o "no_show"


@router.get("/reservations")
def get_reservations(date: date, _=Depends(require_rp_token)):
    result = (
        supabase.table("reservations")
        .select("id, customer_name, occupants, business_date, status, confirmation_code, tables(table_type)")
        .eq("business_date", str(date))
        .neq("status", "cancelled")
        .execute()
    )
    return result.data


@router.patch("/reservations/{reservation_id}")
def update_reservation_status(
    reservation_id: str,
    body: ReservationStatusUpdate,
    _=Depends(require_rp_token),
):
    if body.status not in ("arrived", "no_show"):
        raise HTTPException(status_code=400, detail="Status debe ser 'arrived' o 'no_show'")

    result = (
        supabase.table("reservations")
        .update({"status": body.status})
        .eq("id", reservation_id)
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=404, detail="Reservación no encontrada")

    return result.data[0]
