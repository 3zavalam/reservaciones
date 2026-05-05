import { useState } from "react"
import type { Table, TableGroup } from "../types"
import TableListItem from "./TableListItem"
import VenueMap from "./VenueMap"

type Props = {
  tables: Table[]
  groups: TableGroup[]
  date: string
  onSelect: (group: TableGroup) => void
}

type SortMode = "best" | "cheapest"

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number)
  return new Date(year, month - 1, day).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
}

const TableList = ({ tables, groups, date, onSelect }: Props) => {
  const [sort, setSort] = useState<SortMode>("best")
  const [selectedTableId, setSelectedTableId] = useState<string | undefined>()
  const [highlightType, setHighlightType] = useState<string | undefined>()

  const sorted = [...groups].sort((a, b) => {
    const aOut = a.available.length === 0
    const bOut = b.available.length === 0
    if (aOut !== bOut) return aOut ? 1 : -1
    return sort === "cheapest"
      ? a.min_spend - b.min_spend
      : b.min_spend - a.min_spend
  })

  function handleTableSelect(table: Table) {
    setSelectedTableId(table.id)
    setHighlightType(table.table_type)
    const group = groups.find((g) => g.table_type === table.table_type)
    if (group) onSelect(group)
  }

  function handleGroupSelect(group: TableGroup) {
    setHighlightType(group.table_type)
    const firstAvailable = group.available[0]
    if (firstAvailable) setSelectedTableId(firstAvailable.id)
    onSelect(group)
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header sticky */}
      <div className="sticky top-0 bg-black z-10 border-b border-white/10">
        <div className="px-4 pt-6 pb-3">
          <h1 className="text-xl font-bold text-white">Selecciona tu mesa</h1>
          <p className="text-sm text-zinc-400 capitalize mt-0.5">{formatDate(date)}</p>
        </div>

        {/* Tabs */}
        <div className="flex">
          <button
            onClick={() => setSort("best")}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
              sort === "best"
                ? "border-white text-white"
                : "border-transparent text-zinc-500"
            }`}
          >
            Mejores mesas
          </button>
          <button
            onClick={() => setSort("cheapest")}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
              sort === "cheapest"
                ? "border-white text-white"
                : "border-transparent text-zinc-500"
            }`}
          >
            Precio más bajo
          </button>
        </div>
      </div>

      {/* Mapa — borde a borde */}
      <VenueMap
        tables={tables}
        selectedTableId={selectedTableId}
        highlightType={highlightType}
        onTableSelect={handleTableSelect}
        showLegend={false}
      />

      {/* Disclaimer */}
      <p className="text-xs text-zinc-500 text-center px-6 py-3 border-b border-white/5">
        Al reservar se te asignará una mesa disponible de esa zona — no una mesa específica.
      </p>

      {/* Lista */}
      <div className="flex-1">
        {sorted.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center mt-12">
            No hay mesas disponibles para esta fecha.
          </p>
        ) : (
          sorted.map((group) => (
            <TableListItem key={group.table_type} group={group} onSelect={handleGroupSelect} />
          ))
        )}
      </div>
    </div>
  )
}

export default TableList
