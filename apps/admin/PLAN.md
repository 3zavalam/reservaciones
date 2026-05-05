# Plan — Admin Web (Step 4)

## Stack
- React + Vite + TypeScript + Tailwind (ya configurado)
- `@supabase/supabase-js` para Auth + fetch directo del venue
- `react-router-dom` para navegación
- API en `http://localhost:8000/api/v1/admin/*` con JWT en header

## Estructura de archivos a crear

```
src/
  lib/
    supabase.ts        ← cliente Supabase (anon key)
    api.ts             ← fetch helpers con auth header
  contexts/
    AuthContext.tsx    ← session, login, logout, venue_id
  components/
    ProtectedRoute.tsx ← redirige a /login si no hay sesión
    Layout.tsx         ← sidebar/nav + outlet
  pages/
    LoginPage.tsx      ← form email+password
    DashboardPage.tsx  ← stats + reservaciones + botón RP
    TablesPage.tsx     ← lista mesas + crear/editar
  App.tsx              ← router setup
.env.example
```

## Pasos

- [ ] **Paso 1 — Setup**: instalar deps + `supabase.ts` + `.env.example`
- [ ] **Paso 2 — Auth**: `AuthContext` + `ProtectedRoute` + `LoginPage` + `App.tsx` con router
- [ ] **Paso 3 — Layout**: `Layout.tsx` con sidebar (Dashboard / Mesas) + logout
- [ ] **Paso 4 — Dashboard**: stats del día + lista reservaciones + generar link RP
- [ ] **Paso 5 — Mesas**: lista + modal crear + modal editar

## Notas de implementación

- Al hacer login, se fetchea el venue del usuario desde Supabase directo (RLS filtra por `admin_user_id = auth.uid()`)
- El `venue_id` se guarda en el AuthContext para usarse en todos los endpoints
- Los endpoints de API usan `Authorization: Bearer <supabase_jwt>` 
- `table_type` existe en la tabla (lo usa el client web) — se incluye en crear/editar mesa
- `GET /api/v1/admin/tables` requiere `?venue_id=...`
- `POST /api/v1/admin/rp-tokens` requiere `{ venue_id, business_date }` en body
- Tema oscuro, desktop-first

## API endpoints usados

| Método | Endpoint | Params |
|--------|----------|--------|
| GET | `/admin/reservations?date=YYYY-MM-DD` | header JWT |
| GET | `/admin/tables?venue_id=xxx` | header JWT |
| POST | `/admin/tables` | body: TableCreate |
| PUT | `/admin/tables/:id` | body: TableUpdate |
| POST | `/admin/rp-tokens` | body: `{ venue_id, business_date }` |
