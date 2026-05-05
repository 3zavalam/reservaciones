# PLAN — RP Web (Step 5)

## Archivos a crear/modificar

1. **package.json** — agregar `react-router-dom`
2. **src/main.tsx** — envolver con `BrowserRouter`
3. **src/lib/api.ts** — funciones `fetchReservations` y `patchReservation` (sin auth, token en query/body)
4. **src/types.ts** — tipos `Reservation` y `ReservationStatus`
5. **src/App.tsx** — definir ruta `/rp/:venue_id` con react-router-dom
6. **src/pages/RPPage.tsx** — pantalla principal:
   - Lee `venue_id` de params, `date` y `token` de query params
   - Al montar: llama GET `/api/v1/rp/reservations?date=...&token=...`
   - Si falla (401/404): muestra `<InvalidTokenScreen />`
   - Si ok: muestra lista de reservaciones
7. **src/components/ReservationCard.tsx** — tarjeta individual:
   - Muestra: código, nombre, `table_type`, # personas, status
   - Si `status === 'pending'`: botones Llegó (verde) + No Show (rojo)
   - Si `arrived` o `no_show`: badge de status, sin botones
8. **src/components/InvalidTokenScreen.tsx** — pantalla de error

## Orden de implementación (uno por uno)

- [x] Paso 1: Instalar `react-router-dom` y configurar ruta base en `main.tsx` + `App.tsx`
- [x] Paso 2: Crear `src/types.ts` y `src/lib/api.ts`
- [x] Paso 3: Crear `InvalidTokenScreen.tsx`
- [x] Paso 4: Crear `ReservationCard.tsx`
- [x] Paso 5: Crear `RPPage.tsx` (lógica de fetch + render)
