export type Table = {
  id: string
  table_number: string
  table_type: string
  capacity: number
  min_spend: number
  pos_x: number
  pos_y: number
  radius: number | null
  schedule_config: Record<string, { min_spend: number; active: boolean }> | null
  available: boolean
}

export type TableGroup = {
  table_type: string
  color: string
  tables: Table[]
  available: Table[]
  min_spend: number
  capacity: number
}

export type ReservationPayload = {
  table_id: string
  customer_name: string
  customer_phone?: string
  occupants: number
  business_date: string // YYYY-MM-DD
}

export type ReservationResult = {
  confirmation_code: string
}

import { TYPE_COLORS, DEFAULT_COLOR } from "@antros/types"
export { TYPE_COLORS, DEFAULT_COLOR }

export function groupTables(tables: Table[]): TableGroup[] {
  const map = new Map<string, Table[]>()
  for (const table of tables) {
    const group = map.get(table.table_type) ?? []
    group.push(table)
    map.set(table.table_type, group)
  }
  return Array.from(map.entries()).map(([table_type, tables]) => ({
    table_type,
    color: TYPE_COLORS[table_type] ?? DEFAULT_COLOR,
    tables,
    available: tables.filter((t) => t.available),
    min_spend: Math.min(...tables.map((t) => t.min_spend)),
    capacity: Math.max(...tables.map((t) => t.capacity)),
  }))
}
