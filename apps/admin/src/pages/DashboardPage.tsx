import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { apiGet, apiPost, apiPatch } from "../lib/api";
import { type ReservationStatus, STATUS_LABEL } from "@antros/types";

interface Table {
  id: string;
  table_number: string;
  table_type: string;
  capacity: number;
  min_spend: number;
  is_active: boolean;
}

interface Reservation {
  id: string;
  table_id: string;
  confirmation_code: string;
  customer_name: string;
  customer_phone: string | null;
  occupants: number;
  status: ReservationStatus;
  tables: { table_number: string; table_type: string } | null;
}

interface RpToken {
  token: string;
}


const STATUS_COLOR: Record<string, string> = {
  pending: "text-blue-400 bg-blue-400/10",
  arrived: "text-emerald-400 bg-emerald-400/10",
  no_show: "text-red-400 bg-red-400/10",
  cancelled: "text-zinc-500 bg-zinc-500/10",
};

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatBusinessDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  const weekday = d.toLocaleDateString("es-MX", { weekday: "long" });
  const dayNum = d.getDate();
  const monthName = d.toLocaleDateString("es-MX", { month: "long" });
  return `Noche: ${capitalize(weekday)} ${dayNum} ${capitalize(monthName)}`;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatCurrency(n: number) {
  return "$" + n.toLocaleString("es-MX", { minimumFractionDigits: 0 });
}

export default function DashboardPage() {
  const { venue, session } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(false);
  const [rpLink, setRpLink] = useState<string | null>(null);
  const [rpLoading, setRpLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const [newResModal, setNewResModal] = useState(false);
  const [newRes, setNewRes] = useState({ table_id: "", customer_name: "", occupants: "1" });
  const [newResError, setNewResError] = useState<string | null>(null);
  const [newResSaving, setNewResSaving] = useState(false);

  function handleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  function sortIcon(key: string) {
    if (!sort || sort.key !== key) return <span className="ml-1 opacity-30">↕</span>;
    return <span className="ml-1">{sort.dir === "asc" ? "↑" : "↓"}</span>;
  }

  function getSortValue(r: Reservation, key: string): string | number {
    if (key === "confirmation_code") return r.confirmation_code;
    if (key === "customer_name") return r.customer_name;
    if (key === "customer_phone") return r.customer_phone ?? "";
    if (key === "table_type") return r.tables?.table_type ?? "";
    if (key === "table_number") return r.tables?.table_number ?? "";
    if (key === "occupants") return r.occupants;
    if (key === "status") return r.status;
    return "";
  }

  const sortedReservations = sort
    ? [...reservations].sort((a, b) => {
        const av = getSortValue(a, sort.key);
        const bv = getSortValue(b, sort.key);
        const cmp = typeof av === "number" ? av - (bv as number) : String(av).localeCompare(String(bv), "es");
        return sort.dir === "asc" ? cmp : -cmp;
      })
    : reservations;

  const fetchData = useCallback(async () => {
    if (!venue) return;
    setLoading(true);
    try {
      const [resData, tablesData] = await Promise.all([
        apiGet<Reservation[]>(`/api/v1/admin/reservations?date=${date}`),
        apiGet<Table[]>(`/api/v1/admin/tables?venue_id=${venue.id}`),
      ]);
      setReservations(resData);
      setTables(tablesData);
    } catch {
      setReservations([]);
      setTables([]);
    } finally {
      setLoading(false);
    }
  }, [date, venue]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Stats
  const activeTables = tables.filter((t) => t.is_active);
  const activeRes = reservations.filter((r) => r.status !== "cancelled");
  const totalPax = activeRes.reduce((sum, r) => sum + r.occupants, 0);

  const tableMap = Object.fromEntries(tables.map((t) => [t.id, t]));
  const consumoGarantizado = activeRes.reduce((sum, r) => {
    return sum + (tableMap[r.table_id]?.min_spend ?? 0);
  }, 0);

  async function updateStatus(id: string, status: Reservation["status"]) {
    setUpdatingId(id);
    try {
      await apiPatch(`/api/v1/admin/reservations/${id}`, { status });
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
    } catch {
      // silently ignore
    } finally {
      setUpdatingId(null);
    }
  }

  const tableTypes = [...new Set(tables.map((t) => t.table_type).filter(Boolean))];

  async function handleCreateReservation() {
    setNewResError(null);
    if (!newRes.customer_name.trim()) return setNewResError("El nombre es requerido");
    if (!newRes.occupants || Number(newRes.occupants) < 1) return setNewResError("Personas inválido");
    setNewResSaving(true);
    try {
      const created = await apiPost<Reservation>("/api/v1/admin/reservations", {
        table_id: (newRes.table_id && newRes.table_id !== "sin_mesa") ? newRes.table_id : null,
        customer_name: newRes.customer_name.trim(),
        occupants: Number(newRes.occupants),
        business_date: date,
      });
      setReservations((prev) => [created, ...prev]);
      setNewResModal(false);
      setNewRes({ table_id: "", customer_name: "", occupants: "1" });
    } catch (e: unknown) {
      setNewResError(e instanceof Error ? e.message : "Error al crear reservación");
    } finally {
      setNewResSaving(false);
    }
  }

  async function generateRpLink() {
    if (!venue) return;
    setRpLoading(true);
    setRpLink(null);
    try {
      const data = await apiPost<RpToken>("/api/v1/admin/rp-tokens", {
        venue_id: venue.id,
        business_date: date,
      });
      const base = import.meta.env.VITE_RP_APP_URL ?? `http://localhost:8081`;
      setRpLink(`${base}/rp/${venue.id}?date=${date}&token=${data.token}`);
    } catch {
      alert("Error al generar el link");
    } finally {
      setRpLoading(false);
    }
  }

  async function copyLink() {
    if (rpLink) {
      await navigator.clipboard.writeText(rpLink);
    }
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Recepción</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Control de Entrada</p>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-zinc-400 text-sm">{formatBusinessDate(date)}</p>
          <input
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setRpLink(null); }}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-zinc-500 transition-colors"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-zinc-500 text-xs uppercase tracking-widest mb-3">Mesas reservadas</p>
          <p className="text-3xl font-bold text-white">
            {activeRes.length}
            <span className="text-zinc-500 text-xl font-normal">/{activeTables.length}</span>
          </p>
          <p className="text-zinc-500 text-xs mt-1">{activeTables.length - activeRes.length} disponibles</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <p className="text-zinc-500 text-xs uppercase tracking-widest mb-3">Personas esperadas</p>
          <p className="text-3xl font-bold text-white">{totalPax}</p>
          <p className="text-zinc-500 text-xs mt-1">Aforo confirmado</p>
        </div>
      </div>

      {/* RP Link */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-8 flex items-center gap-4">
        <div className="flex-1">
          <p className="text-white text-sm font-medium">Link para RP</p>
          {rpLink ? (
            <p className="text-zinc-400 text-xs font-mono mt-0.5 truncate">{rpLink}</p>
          ) : (
            <p className="text-zinc-500 text-xs mt-0.5">Genera un link de acceso para el RP de esta fecha</p>
          )}
        </div>
        {rpLink ? (
          <button
            onClick={copyLink}
            className="flex-shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            Copiar link
          </button>
        ) : (
          <button
            onClick={generateRpLink}
            disabled={rpLoading}
            className="flex-shrink-0 bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {rpLoading ? "Generando..." : "Generar link"}
          </button>
        )}
      </div>

      {/* Reservations table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-white text-sm font-medium">Lista de Reservaciones</h2>
          <div className="flex items-center gap-3">
            <span className="text-zinc-500 text-xs">{activeRes.length} total</span>
            <button
              onClick={() => { setNewRes({ table_id: "", customer_name: "", occupants: "1" }); setNewResError(null); setNewResModal(true); }}
              className="bg-white text-black text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-zinc-200 transition-colors"
            >
              + Nueva reservación
            </button>
          </div>
        </div>

        {loading ? (
          <div className="px-5 py-10 text-center text-zinc-500 text-sm">Cargando...</div>
        ) : reservations.length === 0 ? (
          <div className="px-5 py-10 text-center text-zinc-500 text-sm">Sin reservaciones para este día</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-wider">
                {(["confirmation_code", "customer_name", "customer_phone", "table_type", "table_number", "occupants", "status"] as const).map((key, i) => (
                  <th
                    key={key}
                    onClick={() => handleSort(key)}
                    className="text-left px-5 py-3 font-medium cursor-pointer hover:text-white transition-colors select-none"
                  >
                    {["Código", "Nombre", "Teléfono", "Tipo", "Mesa", "Pax", "Estado"][i]}
                    {sortIcon(key)}
                  </th>
                ))}
                <th className="text-right px-5 py-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sortedReservations.map((r) => {
                const busy = updatingId === r.id;
                return (
                  <tr key={r.id} className="border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/20 transition-colors">
                    <td className="px-5 py-3 font-mono text-emerald-400 font-medium">
                      R-{r.confirmation_code}
                    </td>
                    <td className="px-5 py-3 text-white">{r.customer_name}</td>
                    <td className="px-5 py-3 text-zinc-400">{r.customer_phone ?? "—"}</td>
                    <td className="px-5 py-3 text-zinc-400">{r.tables?.table_type ?? "—"}</td>
                    <td className="px-5 py-3 text-zinc-400">{r.tables?.table_number ?? "—"}</td>
                    <td className="px-5 py-3 text-zinc-400">{r.occupants}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[r.status]}`}>
                        {STATUS_LABEL[r.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {r.status === "pending" && (
                          <>
                            <button
                              disabled={busy}
                              onClick={() => updateStatus(r.id, "arrived")}
                              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Llegó
                            </button>
                            <button
                              disabled={busy}
                              onClick={() => updateStatus(r.id, "no_show")}
                              className="flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                            >
                              No Show
                            </button>
                          </>
                        )}
                        {(r.status === "arrived" || r.status === "no_show") && (
                          <div className="flex items-center gap-2">
                            <span className="text-zinc-500 text-xs">Registrado</span>
                            <button
                              disabled={busy}
                              onClick={() => updateStatus(r.id, "pending")}
                              title="Deshacer"
                              className="text-zinc-600 hover:text-zinc-300 text-xs px-2 py-1 rounded transition-colors disabled:opacity-50"
                            >
                              ↩ Deshacer
                            </button>
                          </div>
                        )}
                        {r.status !== "cancelled" && (
                          <button
                            disabled={busy}
                            onClick={() => {
                              if (confirm(`¿Cancelar la reservación de ${r.customer_name}?`))
                                updateStatus(r.id, "cancelled");
                            }}
                            className="text-zinc-600 hover:text-red-400 text-xs px-2 py-1 rounded transition-colors disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                        )}
                        {r.status === "cancelled" && (
                          <span className="text-zinc-600 text-xs">Cancelada</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal nueva reservación */}
      {newResModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-white font-semibold">Nueva reservación</h3>
              <button onClick={() => setNewResModal(false)} className="text-zinc-500 hover:text-white transition-colors text-lg leading-none">×</button>
            </div>

            <div className="px-6 py-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-zinc-400 text-xs">Mesa</label>
                <select
                  value={newRes.table_id}
                  onChange={(e) => setNewRes((p) => ({ ...p, table_id: e.target.value }))}
                  className={inputCls}
                >
                  <option value="">— Seleccionar mesa —</option>
                  <option value="sin_mesa">Sin mesa</option>
                  {tableTypes.map((type) => (
                    <optgroup key={type} label={type}>
                      {tables.filter((t) => t.table_type === type).map((t) => (
                        <option key={t.id} value={t.id}>{t.table_number}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-zinc-400 text-xs">Nombre</label>
                <input
                  type="text"
                  value={newRes.customer_name}
                  onChange={(e) => setNewRes((p) => ({ ...p, customer_name: e.target.value }))}
                  placeholder="Nombre del cliente"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-zinc-400 text-xs">Personas</label>
                <input
                  type="number"
                  min={1}
                  value={newRes.occupants}
                  onChange={(e) => setNewRes((p) => ({ ...p, occupants: e.target.value }))}
                  className={inputCls}
                />
              </div>

              {newResError && <p className="text-red-400 text-sm">{newResError}</p>}
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 flex justify-end gap-3">
              <button onClick={() => setNewResModal(false)} className="text-zinc-400 hover:text-white text-sm transition-colors px-3 py-2">
                Cancelar
              </button>
              <button
                onClick={handleCreateReservation}
                disabled={newResSaving}
                className="bg-white text-black text-sm font-semibold px-5 py-2 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50"
              >
                {newResSaving ? "Guardando..." : "Crear reservación"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-zinc-500 transition-colors";
