from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import public, rp, admin

app = FastAPI(title="Antros Reservaciones API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Ajustar en producción
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(public.router, prefix="/api/v1")
app.include_router(rp.router, prefix="/api/v1/rp")
app.include_router(admin.router, prefix="/api/v1/admin")


@app.get("/health")
def health():
    return {"status": "ok"}
