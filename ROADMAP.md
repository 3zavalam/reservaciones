# Antros Reservaciones — Roadmap

## Stack
- **Monorepo:** npm workspaces
- **API:** FastAPI + Python + supabase-py
- **Fronts:** React + Vite + TypeScript + Tailwind
- **DB:** Supabase (Postgres + Auth)

---

## Steps

### ✅ Step 1 — DB Schema en Supabase
- Tablas: `venues`, `tables`, `reservations`, `rp_tokens`
- `tables` usa `pos_x / pos_y` (float) para posición sobre imagen del plano
- `schedule_config` (jsonb) para config por día de la semana (min_spend, active)
- RLS básico configurado
- Auth: Admin con email/password (cuentas creadas manualmente)

---

### ✅ Step 1.5 — Monorepo Setup
- Estructura creada: `apps/` (admin, api, client, rp) + `packages/types`
- `package.json` raíz con npm workspaces

---

### ✅ Step 2 — API (Node + Express + TypeScript)
Endpoints públicos:
- `GET /api/v1/venues/:venue_id/tables?date=YYYY-MM-DD`
- `POST /api/v1/reservations`

Endpoints RP (validan token):
- `GET /api/v1/rp/reservations?date=YYYY-MM-DD&token=xxx`
- `PATCH /api/v1/rp/reservations/:id`

Endpoints Admin (JWT Supabase):
- `GET /api/v1/admin/reservations?date=YYYY-MM-DD`
- `GET /api/v1/admin/tables`
- `POST /api/v1/admin/tables`
- `PUT /api/v1/admin/tables/:id`
- `POST /api/v1/admin/rp-tokens`

---

### ✅ Step 3 — Client Web (usuarios)
- Lista estilo Ticketmaster agrupada por `table_type` (VIP, Mezzanine, Dance Floor, etc.)
- Plano del antro como thumbnail — la mesa seleccionada se ilumina en azul usando `pos_x`/`pos_y`
- Bottom sheet al seleccionar: nombre, teléfono (opcional), # personas
- Pantalla de confirmación con código (ej. `G-342`)

---

### ✅ Step 4 — Admin Web (gerente)
- Login con Supabase Auth
- Dashboard: stats del día (reservas, personas, consumo mínimo total)
- Lista de reservaciones con status
- Layout de mesas: vista del plano + lista lateral con config por mesa
- Generar link del cadenero (RP token)

---

### ✅ Step 5 — RP Web (cadenero)
- Link público con token: `/rp/:venue_id?date=YYYY-MM-DD&token=xxx`
- Lista de reservaciones de la noche (sin exponer teléfono)
- Marcar como `arrived` o `no_show`
- Token expira a las 6am del día siguiente

---

## Notas clave
- `table_type` define la zona (VIP, Mezzanine, Dance Floor, etc.) — es lo que ve el usuario, no el número de mesa
- `table_number` se queda pero puede ser null — es referencia interna del lugar
- `pos_x / pos_y` se usan en Client Web para pintar un círculo/cuadrado por mesa sobre el plano
- El color del marcador en el plano depende del `table_type` — cuando el usuario selecciona un tipo en la lista, se iluminan todos los marcadores de ese tipo
- La imagen del plano es estática — va en `apps/client/public/`. El gerente la manda y tú la metes al código
- `pos_x`/`pos_y` se setean con un HTML helper local (picas en la imagen y te da los porcentajes), luego los metes a mano en Supabase — se hace una sola vez por venue
- Admin Web: sin drag and drop. El gerente configura cada mesa (tipo, mínimo, capacidad) manualmente
- Concurrencia en reservas: transacción en Postgres que verifica disponibilidad antes de insertar
- RP Web no tiene login, solo valida que el token exista y no haya expirado
- Admin no tiene sign up público — cuentas creadas manualmente en Supabase