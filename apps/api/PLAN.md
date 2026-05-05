# API — Plan de Implementación

## Stack
- FastAPI + Python
- supabase-py (cliente servidor con Service Key)
- uvicorn (servidor local)
- python-jose (verificar JWT de Supabase Auth)
- python-dotenv

---

## Estructura de carpetas final

```
apps/api/
├── main.py                  # App FastAPI, registra routers
├── requirements.txt         # Dependencias Python
├── .env.example             # Variables requeridas (sin valores reales)
└── app/
    ├── config.py            # Lee .env, expone Settings
    ├── database.py          # Crea cliente supabase-py (Service Key), se importa en routers
    ├── dependencies.py      # require_admin() y require_rp_token() para Depends()
    └── routers/
        ├── public.py        # Endpoints sin auth
        ├── rp.py            # Endpoints cadenero (validan token)
        └── admin.py         # Endpoints admin (validan JWT)
```

---

## Pasos

- [x] **Paso 1 — Setup base**
  - `requirements.txt` con todas las dependencias
  - `.env.example` con las variables necesarias
  - `main.py` con la app FastAPI y CORS configurado
  - `app/config.py` leyendo el `.env`
  - `app/database.py` con el cliente Supabase inicializado

- [x] **Paso 2 — Auth / Dependencies**
  - `app/dependencies.py`
  - `require_admin()`: verifica JWT de Supabase en el header `Authorization: Bearer`
  - `require_rp_token()`: valida que el token exista en la tabla `rp_tokens` y no haya expirado

- [x] **Paso 3 — Router público**
  - `GET /api/v1/venues/:venue_id/tables?date=YYYY-MM-DD` — devuelve mesas con disponibilidad
  - `POST /api/v1/reservations` — crea reservación con transacción Postgres (manejo de concurrencia)

- [x] **Paso 4 — Router RP**
  - `GET /api/v1/rp/reservations?date=YYYY-MM-DD&token=xxx` — lista reservaciones sin exponer teléfono
  - `PATCH /api/v1/rp/reservations/:id` — actualiza status a `arrived` o `no_show`

- [x] **Paso 5 — Router Admin**
  - `GET /api/v1/admin/reservations?date=YYYY-MM-DD`
  - `GET /api/v1/admin/tables`
  - `POST /api/v1/admin/tables`
  - `PUT /api/v1/admin/tables/:id`
  - `POST /api/v1/admin/rp-tokens`

---

## Notas
- El cliente Supabase usa **Service Key** (bypasea RLS) — nunca exponer en el frontend
- La concurrencia en `POST /reservations` se resuelve con una transacción Postgres via RPC o `select for update`
- Los tokens RP expiran a las 6am del día siguiente (lógica validada en `require_rp_token`)
- Admin no tiene sign up público — cuentas creadas manualmente en Supabase Dashboard
