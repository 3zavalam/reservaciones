import { useEffect, useState } from "react"
import { fetchTables, createReservation } from "./api"
import { groupTables } from "./types"
import type { Table, TableGroup, ReservationPayload } from "./types"
import TableList from "./components/TableList"
import ReservationSheet from "./components/ReservationSheet"
import ConfirmationView from "./components/ConfirmationView"

type View = "list" | "sheet" | "confirmation"

function parseUrlParams(): { venueId: string | null; date: string } {
  const venueId = window.location.pathname.replace(/^\//, "") || null
  const params = new URLSearchParams(window.location.search)
  const today = new Date()
  const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
  const date = params.get("date") ?? localDate
  return { venueId, date }
}

const App = () => {
  const { venueId, date } = parseUrlParams()

  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const [currentView, setCurrentView] = useState<View>("list")
  const [selectedGroup, setSelectedGroup] = useState<TableGroup | null>(null)
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    if (!venueId) {
      setFetchError("URL inválida: falta el venue_id")
      setLoading(false)
      return
    }
    fetchTables(venueId, date)
      .then(setTables)
      .catch(() => setFetchError("No se pudieron cargar las mesas"))
      .finally(() => setLoading(false))
  }, [venueId, date])

  function handleSelectGroup(group: TableGroup) {
    setSelectedGroup(group)
    setSubmitError(null)
    setCurrentView("sheet")
  }

  function handleCloseSheet() {
    setSelectedGroup(null)
    setSubmitError(null)
    setCurrentView("list")
  }

  async function handleConfirmReservation(payload: Omit<ReservationPayload, "table_id">) {
    if (!selectedGroup || selectedGroup.available.length === 0 || !venueId) return
    const table = selectedGroup.available[0]
    setSubmitting(true)
    setSubmitError(null)
    try {
      const result = await createReservation({ ...payload, table_id: table.id })
      setConfirmationCode(result.confirmation_code)
      setCurrentView("confirmation")
    } catch (err) {
      const msg = err instanceof Error ? err.message : "ERROR_GENERICO"
      if (msg === "MESA_NO_DISPONIBLE") {
        setSubmitError("Alguien acaba de reservar esta mesa. Por favor elige otra.")
      } else {
        setSubmitError("Ocurrió un error. Inténtalo de nuevo.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black text-white">
        <p className="text-zinc-400">Cargando mesas...</p>
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black text-white">
        <p className="text-red-400">{fetchError}</p>
      </div>
    )
  }

  const groups = groupTables(tables)

  return (
    <div className="bg-black min-h-screen text-white">
      <div className="mx-auto w-full max-w-md min-h-screen relative">
        {currentView === "list" && (
          <TableList tables={tables} groups={groups} date={date} onSelect={handleSelectGroup} />
        )}
        {currentView === "sheet" && selectedGroup && (
          <ReservationSheet
            group={selectedGroup}
            tables={tables}
            date={date}
            submitting={submitting}
            submitError={submitError}
            onConfirm={handleConfirmReservation}
            onClose={handleCloseSheet}
          />
        )}
        {currentView === "confirmation" && confirmationCode && (
          <ConfirmationView confirmationCode={confirmationCode} />
        )}
      </div>
    </div>
  )
}

export default App
