from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from datetime import date

from app.database import supabase

router = APIRouter()


class ReservationCreate(BaseModel):
    table_id: str
    customer_name: str
    customer_phone: str | None = None
    occupants: int
    business_date: date


@router.get("/venues/{venue_id}/tables")
def get_tables(venue_id: str, date: date):
    # Trae todas las mesas activas del venue
    tables_res = (
        supabase.table("tables")
        .select("id, table_number, table_type, capacity, min_spend, pos_x, pos_y, radius, schedule_config")
        .eq("venue_id", venue_id)
        .eq("is_active", True)
        .execute()
    )
    tables = tables_res.data

    if not tables:
        return []

    table_ids = [t["id"] for t in tables]

    # Trae reservaciones existentes para esas mesas en la fecha dada
    reservations_res = (
        supabase.table("reservations")
        .select("table_id")
        .in_("table_id", table_ids)
        .eq("business_date", str(date))
        .neq("status", "cancelled")
        .execute()
    )
    reserved_ids = {r["table_id"] for r in reservations_res.data}

    # Agrega el campo available a cada mesa
    for table in tables:
        table["available"] = table["id"] not in reserved_ids

    return tables


@router.post("/reservations", status_code=201)
def create_reservation(body: ReservationCreate):
    try:
        result = supabase.rpc(
            "create_reservation",
            {
                "p_table_id": body.table_id,
                "p_customer_name": body.customer_name,
                "p_customer_phone": body.customer_phone,
                "p_occupants": body.occupants,
                "p_business_date": str(body.business_date),
            },
        ).execute()
    except Exception as e:
        if "MESA_NO_DISPONIBLE" in str(e):
            raise HTTPException(status_code=409, detail="La mesa ya está reservada")
        raise HTTPException(status_code=500, detail="Error al crear la reservación")

    return result.data
