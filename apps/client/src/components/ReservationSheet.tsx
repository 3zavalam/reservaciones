import { useState } from "react"
import type { Table, TableGroup, ReservationPayload } from "../types"
import PeopleCounter from "./PeopleCounter"
import VenueMap from "./VenueMap"

type Props = {
  group: TableGroup
  tables: Table[]
  date: string
  submitting: boolean
  submitError: string | null
  onConfirm: (payload: Omit<ReservationPayload, "table_id">) => void
  onClose: () => void
}

const ReservationSheet = ({ group, tables, date, submitting, submitError, onConfirm, onClose }: Props) => {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [occupants, setOccupants] = useState(1)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    onConfirm({
      customer_name: name.trim(),
      customer_phone: phone.trim() || undefined,
      occupants,
      business_date: date,
    })
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Form */}
      <div className="flex-1 px-4 pt-6 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">{group.table_type}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-white text-xl"
          >
            ✕
          </button>
        </div>

        {/* Chip */}
        <div className="mb-5">
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-semibold text-black"
            style={{ backgroundColor: group.color }}
          >
            {group.table_type}
          </span>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          <div className="bg-zinc-900 rounded-xl p-3 text-center">
            <p className="text-xs text-zinc-400 mb-1">Consumo Mín.</p>
            <p className="text-sm font-bold text-white">
              ${group.min_spend.toLocaleString("es-MX")}
            </p>
          </div>
          <div className="bg-zinc-900 rounded-xl p-3 text-center">
            <p className="text-xs text-zinc-400 mb-1">Capacidad</p>
            <p className="text-sm font-bold text-white">{group.capacity} personas</p>
          </div>
          <div className="bg-zinc-900 rounded-xl p-3 text-center">
            <p className="text-xs text-zinc-400 mb-1">Disponibles</p>
            <p className="text-sm font-bold text-white">
              {group.available.length} de {group.tables.length}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nombre completo *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Tu nombre"
              className="w-full bg-zinc-900 text-white rounded-xl px-4 py-3 text-sm placeholder-zinc-500 outline-none focus:ring-2 focus:ring-white/20"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Teléfono (opcional)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+52 55 1234 5678"
              className="w-full bg-zinc-900 text-white rounded-xl px-4 py-3 text-sm placeholder-zinc-500 outline-none focus:ring-2 focus:ring-white/20"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-2">Personas</label>
            <PeopleCounter value={occupants} max={group.capacity} onChange={setOccupants} />
          </div>

          {occupants === group.capacity && (
            <p className="text-xs text-zinc-400 text-center">
              ¿Requieres más personas?{" "}
              <a
                href="https://wa.me/5215512345678"
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-400 underline"
              >
                Escríbenos al 55 1234 5678
              </a>
            </p>
          )}

          {submitError && (
            <p className="text-red-400 text-sm text-center">{submitError}</p>
          )}

          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="w-full bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold py-4 rounded-xl text-sm transition-colors mt-1"
          >
            {submitting ? "Confirmando..." : "Confirmar Reserva"}
          </button>
        </form>
      </div>

      {/* Mapa — solo mesas del tipo seleccionado */}
      <div className="border-t border-white/10">
        <VenueMap
          tables={tables}
          highlightType={group.table_type}
          onTableSelect={() => {}}
          showLegend={false}
        />
      </div>
    </div>
  )
}

export default ReservationSheet
