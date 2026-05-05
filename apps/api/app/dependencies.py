from fastapi import HTTPException, Security, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from datetime import datetime, timezone

from app.database import supabase

bearer_scheme = HTTPBearer()


def require_admin(credentials: HTTPAuthorizationCredentials = Security(bearer_scheme)):
    token = credentials.credentials
    try:
        response = supabase.auth.get_user(token)
        if not response.user:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")
    except Exception:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")


def require_rp_token(token: str = Query(...)):
    result = (
        supabase.table("rp_tokens")
        .select("id, expires_at")
        .eq("token", token)
        .single()
        .execute()
    )

    if not result.data:
        raise HTTPException(status_code=401, detail="Token inválido")

    expires_at = datetime.fromisoformat(result.data["expires_at"].replace("Z", "+00:00"))
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Token expirado")
