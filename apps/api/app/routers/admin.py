import secrets
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from datetime import date, datetime, timezone
from typing import Any

from app.database import supabase
from app.dependencies import require_admin

router = APIRouter()


# ---------- Models ----------

class TableCreate(BaseModel):
    venue_id: str
    table_number: str
    table_type: str | None = None
    capacity: int
    min_spend: float = 0
    pos_x: float | None = None
    pos_y: float | None = None
    radius: float | None = None
    schedule_config: dict[str, Any] = {}


class TableUpdate(BaseModel):
    table_number: str | None = None
    table_type: str | None = None
    capacity: int | None = None
    min_spend: float | None = None
    pos_x: float | None = None
    pos_y: float | None = None
    radius: float | None = None
    is_active: bool | None = None
    schedule_config: dict[str, Any] | None = None


class ReservationCreate(BaseModel):
    table_id: str | None = None
    customer_name: str
    customer_phone: str | None = None
    occupants: int
    business_date: date


class RpTokenCreate(BaseModel):
    venue_id: str
    business_date: date


# ---------- Reservations ----------

@router.get("/reservations")
def get_reservations(date: date, _=Depends(require_admin)):
    result = (
        supabase.table("reservations")
        .select("*, tables(table_number, table_type, venue_id)")
        .eq("business_date", str(date))
        .execute()
    )
    return result.data


@router.patch("/reservations/{reservation_id}")
def update_reservation_status(reservation_id: str, body: dict, _=Depends(require_admin)):
    allowed = {"pending", "arrived", "no_show", "cancelled"}
    status = body.get("status")
    if status not in allowed:
        raise HTTPException(status_code=400, detail="Status inválido")
    result = (
        supabase.table("reservations")
        .update({"status": status})
        .eq("id", reservation_id)
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Reservación no encontrada")
    return result.data[0]


@router.post("/reservations", status_code=201)
def create_reservation(body: ReservationCreate, _=Depends(require_admin)):
    result = (
        supabase.table("reservations")
        .insert({
            "table_id": body.table_id,
            "customer_name": body.customer_name,
            "customer_phone": body.customer_phone,
            "occupants": body.occupants,
            "business_date": str(body.business_date),
        })
        .execute()
    )
    return result.data[0]


# ---------- Tables ----------

@router.get("/tables")
def get_tables(venue_id: str, _=Depends(require_admin)):
    result = (
        supabase.table("tables")
        .select("*")
        .eq("venue_id", venue_id)
        .execute()
    )
    return result.data


@router.post("/tables", status_code=201)
def create_table(body: TableCreate, _=Depends(require_admin)):
    result = (
        supabase.table("tables")
        .insert(body.model_dump())
        .execute()
    )
    return result.data[0]


@router.delete("/tables/{table_id}", status_code=204)
def delete_table(table_id: str, _=Depends(require_admin)):
    result = (
        supabase.table("tables")
        .delete()
        .eq("id", table_id)
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Mesa no encontrada")


@router.put("/tables/{table_id}")
def update_table(table_id: str, body: TableUpdate, _=Depends(require_admin)):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}

    if not updates:
        raise HTTPException(status_code=400, detail="No hay campos para actualizar")

    result = (
        supabase.table("tables")
        .update(updates)
        .eq("id", table_id)
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=404, detail="Mesa no encontrada")

    return result.data[0]


# ---------- RP Tokens ----------

@router.post("/rp-tokens", status_code=201)
def create_rp_token(body: RpTokenCreate, _=Depends(require_admin)):
    # Token aleatorio de 32 chars
    token = secrets.token_urlsafe(24)

    # Expira a las 6am UTC del día siguiente al business_date
    next_day = datetime(
        body.business_date.year,
        body.business_date.month,
        body.business_date.day,
        6, 0, 0,
        tzinfo=timezone.utc,
    )
    # Si business_date es viernes, el token expira el sábado a las 6am
    from datetime import timedelta
    expires_at = next_day + timedelta(days=1)

    result = (
        supabase.table("rp_tokens")
        .insert({
            "venue_id": body.venue_id,
            "token": token,
            "business_date": str(body.business_date),
            "expires_at": expires_at.isoformat(),
        })
        .execute()
    )

    return result.data[0]
