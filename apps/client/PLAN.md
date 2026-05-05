# Plan — Client Web (Step 3)

## Stack
React 18 + Vite + TypeScript + Tailwind CSS  
Sin router externo — una sola página, estado local con `useState`/`useEffect`  
Sin login, pantalla pública

---

## URL
```
/:venue_id?date=YYYY-MM-DD
```
`venue_id` y `date` se leen de `window.location` al montar la app.

---

## Contratos con la API

### GET `/api/v1/venues/:venue_id/tables?date=YYYY-MM-DD`
Respuesta (array):
```ts
type Table = {
  id: string
  table_number: string     // nombre visible, ej. "Mesa VIP 1"
  table_type: string       // ej. "VIP", "Mezzanine", "Dance Floor"
  capacity: number
  min_spend: number
  pos_x: number            // porcentaje sobre el plano (0–100)
  pos_y: number            // porcentaje sobre el plano (0–100)
  schedule_config: Record<string, { min_spend: number; active: boolean }> | null
  available: boolean
}
```

### POST `/api/v1/reservations`
Body:
```ts
{
  table_id: string         // id de una mesa disponible del grupo seleccionado
  customer_name: string
  customer_phone?: string
  occupants: number
  business_date: string    // YYYY-MM-DD
}
```
Respuesta éxito `201`:
```ts
{ confirmation_code: string }   // ej. "G-342"
```
Error `409` → "La mesa ya está reservada"  
Error `500` → error genérico

---

## Tipos internos

```ts
type TableGroup = {
  table_type: string
  color: string            // color hex fijo por tipo
  tables: Table[]          // todas las mesas del tipo
  available: Table[]       // solo las disponibles
  min_spend: number        // mínimo del grupo
  capacity: number         // máximo del grupo
}
```

**Colores fijos por `table_type`:**
| Tipo | Color |
|---|---|
| VIP | `#ec4899` (rosa) |
| Mezzanine | `#3b82f6` (azul) |
| Dance Floor | `#22c55e` (verde) |
| Otros | `#a855f7` (morado) |

---

## Estructura de componentes

```
src/
  main.tsx                  — monta <App />, inyecta Tailwind
  App.tsx                   — orquesta las 3 vistas con estado local
  api.ts                    — fetchTables() y createReservation()
  types.ts                  — tipos Table, TableGroup, ReservationPayload, etc.
  components/
    TableList.tsx           — Vista 1: lista scrolleable agrupada por table_type
    TableListItem.tsx       — Fila por grupo (thumbnail + nombre tipo + disponibles + min_spend)
    TableThumbnail.tsx      — Miniatura del plano (plano.png) con dots en pos_x/pos_y
    ReservationSheet.tsx    — Vista 2: bottom-sheet con info del grupo + form
    ConfirmationView.tsx    — Vista 3: pantalla de confirmación
    PeopleCounter.tsx       — Botones − / + para Personas
```

---

## Estado en App.tsx

```ts
type View = 'list' | 'sheet' | 'confirmation'

// estado
tables: Table[]
loading: boolean
fetchError: string | null
selectedGroup: TableGroup | null
confirmationCode: string | null
currentView: View
submitting: boolean
submitError: string | null
```

Flujo:
1. `list` — carga tablas al montar; agrupa por `table_type`; muestra TableList
2. Al hacer tap en un grupo disponible → `selectedGroup = group`, `view = 'sheet'`
3. Al enviar el form → toma la primera mesa disponible del grupo → POST
4. Si éxito → `confirmationCode`, `view = 'confirmation'`
5. Si 409 → mensaje de error inline en el sheet ("Alguien acaba de reservar esta mesa")
6. X del sheet → `view = 'list'`, `selectedGroup = null`

---

## Diseño por componente

### `TableList`
- Fondo `bg-black`, texto blanco
- Header fijo: "Selecciona tu mesa" + fecha formateada en español
- Lista con `overflow-y-auto`
- Grupos sin mesas disponibles se muestran con `opacity-40 pointer-events-none`

### `TableListItem`
- Layout: flex row, gap-3
- Izquierda: `<TableThumbnail />` — 56×56px — muestra plano con dots del color del grupo
- Derecha:
  - Nombre del tipo en bold (ej. "VIP")
  - Consumo mínimo en color del grupo
  - "X de Y disponibles" en zinc-400
- Borde inferior sutil `border-b border-white/10`

### `TableThumbnail`
- 56×56px, border-radius sm, `overflow-hidden`
- Fondo: imagen `/plano.png` con `object-cover`
- Encima: dots absolutos en `pos_x`/`pos_y` (porcentaje), del color del grupo
- Dot size: 6×6px, opacidad 80%

### `ReservationSheet`
- Overlay negro semitransparente `fixed inset-0 bg-black/60`
- Sheet: `fixed bottom-0 left-0 right-0`, `bg-zinc-900`, `rounded-t-2xl`, `p-6`
- Animación: `translate-y-0` / `translate-y-full` con `transition-transform`
- Contenido:
  - Fila: nombre del tipo (bold) + botón X (top-right)
  - Chip de color del tipo
  - Cards (3): "Consumo Mín." + "Capacidad" + "Disponibles" (`bg-zinc-800`, rounded)
  - Form:
    - Input: Nombre completo (requerido)
    - Input: Teléfono (opcional, placeholder `+52 55 1234 5678`)
    - `<PeopleCounter />`: mínimo 1, máximo `group.capacity`
  - Botón "Confirmar Reserva" — `bg-green-500 hover:bg-green-400`, full-width
  - Mensaje de error inline si 409

### `PeopleCounter`
- Botón `−` | número | Botón `+`
- Estilo: botones circulares `bg-zinc-700`, número en medio con min-width fijo

### `ConfirmationView`
- `fixed inset-0 bg-black flex flex-col items-center justify-center`
- Ícono check en círculo verde (`text-green-500`, tamaño grande)
- "Mesa Reservada!" — text-2xl font-bold text-white
- Card: código de confirmación grande en `text-green-400 text-4xl font-mono font-bold`
- Subtexto gris: "Toma captura de pantalla y muéstrala en la puerta al llegar"

---

## Dependencias a instalar

| Paquete | Uso |
|---|---|
| `tailwindcss` + `@tailwindcss/vite` | estilos |
| `react-router-dom` | **no se usa** — URL parsing manual |

Solo Tailwind. Sin librerías de UI externas.

---

## Orden de implementación

- [x] **Paso 1** — Instalar y configurar Tailwind en el proyecto
- [x] **Paso 2** — `types.ts` + `api.ts` (fetchTables, createReservation)
- [x] **Paso 3** — `App.tsx` con estado y lógica de vistas (sin UI final)
- [x] **Paso 4** — Actualizar `types.ts` (TableGroup) + `TableThumbnail` (plano + dots) + `TableListItem` (por grupo) + `TableList` (agrupar por table_type) + `App.tsx` (selectedGroup)
- [x] **Paso 5** — `PeopleCounter` + `ReservationSheet` (Vista 2)
- [x] **Paso 6** — `ConfirmationView` (Vista 3)
- [x] **Paso 7** — Manejo de errores: loading state, error 409, error genérico

---

## Notas

- `venue_id` y `date` se parsean de la URL: `window.location.pathname` y `URLSearchParams`
- Si falta `date` en la URL, usar la fecha de hoy como fallback
- Tailwind v4 con el plugin de Vite (`@tailwindcss/vite`) — no necesita `tailwind.config.js`
- Mobile-first: max-width del sheet en desktop ~480px, centrado
- La mesa específica a reservar se elige automáticamente: primera disponible del grupo
- `/plano.png` existe en `apps/client/public/`
