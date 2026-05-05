import { useState } from "react"
import type { Table } from "../types"
import { TYPE_COLORS, DEFAULT_COLOR } from "../types"

interface VenueMapProps {
  tables: Table[]
  selectedTableId?: string
  highlightType?: string   // si se pasa, opaca todos los otros tipos
  onTableSelect: (table: Table) => void
  showLegend?: boolean
}

interface Tooltip {
  table: Table
  x: number
  y: number
}

const VenueMap = ({ tables, selectedTableId, highlightType, onTableSelect, showLegend = true }: VenueMapProps) => {
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  const types = Array.from(new Set(tables.map((t) => t.table_type)))

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Mapa — la imagen determina la altura */}
      <div className="relative w-full bg-zinc-900">
        <img
          src="/plano.png"
          alt="plano del venue"
          className="w-full block"
          style={{ objectFit: "contain" }}
        />

        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            {types.map((type) => {
              const color = TYPE_COLORS[type] ?? DEFAULT_COLOR
              return (
                <filter key={type} id={`glow-${type.replace(/\s+/g, "-")}`}>
                  <feGaussianBlur stdDeviation="0.4" result="blur" />
                  <feFlood floodColor={color} floodOpacity="0.6" result="color" />
                  <feComposite in="color" in2="blur" operator="in" result="glow" />
                  <feMerge>
                    <feMergeNode in="glow" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              )
            })}
          </defs>

          {tables.map((table) => {
            const color = TYPE_COLORS[table.table_type] ?? DEFAULT_COLOR
            const r = table.radius ?? 2
            const isSelected = table.id === selectedTableId
            const isHighlighted = !highlightType || table.table_type === highlightType
            const filterId = `glow-${table.table_type.replace(/\s+/g, "-")}`

            const opacity = isSelected
              ? 0.75
              : !table.available
              ? 0.05
              : isHighlighted
              ? 0.75
              : 0.05

            return (
              <circle
                key={table.id}
                cx={table.pos_x}
                cy={table.pos_y}
                r={isSelected ? r * 1.2 : r}
                fill={isSelected ? "#ffffff" : color}
                opacity={opacity}
                stroke={isSelected ? "#ffffff" : "none"}
                strokeWidth={isSelected ? 0.3 : 0}
                filter={table.available && !isSelected && isHighlighted ? `url(#${filterId})` : undefined}
                style={{
                  cursor: table.available && isHighlighted ? "pointer" : "default",
                  transition: "opacity 0.2s ease, r 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  if (!table.available || !isHighlighted) return
                  const svg = e.currentTarget.closest("svg")!
                  const rect = svg.getBoundingClientRect()
                  const cx = (table.pos_x / 100) * rect.width + rect.left
                  const cy = (table.pos_y / 100) * rect.height + rect.top
                  setTooltip({ table, x: cx, y: cy })
                }}
                onMouseLeave={() => setTooltip(null)}
                onClick={() => table.available && isHighlighted && onTableSelect(table)}
              />
            )
          })}
        </svg>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="fixed z-50 pointer-events-none bg-zinc-800 text-white text-xs rounded-lg px-3 py-2 shadow-lg -translate-x-1/2 -translate-y-full"
            style={{ left: tooltip.x, top: tooltip.y - 8 }}
          >
            <p className="font-semibold">{tooltip.table.table_type}</p>
            <p className="text-zinc-400">
              Consumo mín. ${tooltip.table.min_spend.toLocaleString("es-MX")}
            </p>
          </div>
        )}
      </div>

      {showLegend && (
        <div className="flex flex-wrap gap-x-4 gap-y-2 px-1">
          {types.map((type) => {
            const color = TYPE_COLORS[type] ?? DEFAULT_COLOR
            const available = tables.filter((t) => t.table_type === type && t.available).length
            const total = tables.filter((t) => t.table_type === type).length
            return (
              <div key={type} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span className="text-xs text-zinc-400">
                  {type}{" "}
                  <span className={available === 0 ? "text-zinc-600" : "text-zinc-300"}>
                    ({available}/{total})
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default VenueMap
