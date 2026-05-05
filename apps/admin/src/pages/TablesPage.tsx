import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { apiGet, apiPost, apiPut, apiDelete } from "../lib/api";
import { TYPE_COLORS, DEFAULT_COLOR } from "@antros/types";

interface Table {
  id: string;
  table_number: string;
  table_type: string;
  capacity: number;
  min_spend: number;
  pos_x: number | null;
  pos_y: number | null;
  radius: number | null;
  is_active: boolean;
}

interface TableForm {
  table_number: string;
  table_type: string;
  capacity: string;
  min_spend: string;
  is_active: boolean;
}

const EMPTY_FORM: TableForm = {
  table_number: "",
  table_type: "",
  capacity: "",
  min_spend: "",
  is_active: true,
};

function tableToForm(t: Table): TableForm {
  return {
    table_number: t.table_number,
    table_type: t.table_type ?? "",
    capacity: String(t.capacity),
    min_spend: String(t.min_spend),
    is_active: t.is_active,
  };
}


function typeColor(type: string) {
  return TYPE_COLORS[type] ?? DEFAULT_COLOR;
}

// ---- Floor Plan ----
function FloorPlan({ tables }: { tables: Table[] }) {
  const [tooltip, setTooltip] = useState<string | null>(null);
  const withPos = tables.filter((t) => t.pos_x != null && t.pos_y != null);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mt-8">
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
        <h2 className="text-white text-sm font-medium">Plano del venue</h2>
        {/* Legend — solo tipos presentes en las mesas actuales */}
        <div className="flex items-center gap-4 flex-wrap">
          {Object.entries(TYPE_COLORS)
            .filter(([type]) => tables.some((t) => t.table_type === type))
            .map(([type, color]) => (
              <div key={type} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                <span className="text-zinc-400 text-xs">{type}</span>
              </div>
            ))}
        </div>
      </div>
      <div className="p-5">
        <div className="relative w-full rounded-lg overflow-hidden">
          <img
            src="/plano.png"
            alt="plano"
            className="w-full h-auto block opacity-70"
          />
          {withPos.map((t) => (
            <div
              key={t.id}
              className="absolute group rounded-full border-2 border-black/40 transition-transform hover:scale-110"
              style={{
                left: `${t.pos_x}%`,
                top: `${t.pos_y}%`,
                width: `${(t.radius ?? 2) * 2}%`,
                aspectRatio: "1 / 1",
                transform: "translate(-50%, -50%)",
                backgroundColor: typeColor(t.table_type),
                opacity: t.is_active ? 0.6 : 0.2,
              }}
              onMouseEnter={() => setTooltip(t.id)}
              onMouseLeave={() => setTooltip(null)}
            >
              {/* Tooltip */}
              {tooltip === t.id && (
                <div className="absolute z-10 bottom-full mb-2 left-1/2 -translate-x-1/2 bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 whitespace-nowrap pointer-events-none">
                  <p className="text-white text-xs font-semibold">{t.table_number}</p>
                  <p className="text-zinc-400 text-xs">{t.table_type} · {t.capacity} pax</p>
                  {!t.is_active && <p className="text-zinc-500 text-xs">Inactiva</p>}
                </div>
              )}
            </div>
          ))}
        </div>
        {withPos.length === 0 && (
          <p className="text-center text-zinc-600 text-sm py-4">
            Las mesas aparecen aquí una vez que tengan posición configurada
          </p>
        )}
      </div>
    </div>
  );
}

type SortKey = "table_number" | "table_type" | "capacity" | "min_spend" | "is_active";
type SortDir = "asc" | "desc";

function sortTables(tables: Table[], key: SortKey, dir: SortDir): Table[] {
  return [...tables].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    const cmp =
      typeof av === "boolean"
        ? Number(bv) - Number(av) // activas primero por defecto
        : typeof av === "number"
        ? (av as number) - (bv as number)
        : String(av ?? "").localeCompare(String(bv ?? ""), "es");
    return dir === "asc" ? cmp : -cmp;
  });
}

// ---- Main page ----
export default function TablesPage() {
  const { venue } = useAuth();
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir } | null>(null);

  function handleSort(key: SortKey) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  function sortIcon(key: SortKey) {
    if (!sort || sort.key !== key) return <span className="ml-1 opacity-30">↕</span>;
    return <span className="ml-1">{sort.dir === "asc" ? "↑" : "↓"}</span>;
  }

  const sortedTables = sort ? sortTables(tables, sort.key, sort.dir) : tables;

  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editTarget, setEditTarget] = useState<Table | null>(null);
  const [form, setForm] = useState<TableForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchTables = useCallback(async () => {
    if (!venue) return;
    setLoading(true);
    try {
      const data = await apiGet<Table[]>(`/api/v1/admin/tables?venue_id=${venue.id}`);
      setTables(data);
    } catch {
      setTables([]);
    } finally {
      setLoading(false);
    }
  }, [venue]);

  useEffect(() => { fetchTables(); }, [fetchTables]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditTarget(null);
    setModal("create");
  }

  function openEdit(t: Table) {
    setForm(tableToForm(t));
    setFormError(null);
    setEditTarget(t);
    setModal("edit");
  }

  function closeModal() {
    setModal(null);
    setEditTarget(null);
  }

  function setField<K extends keyof TableForm>(key: K, value: TableForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleDelete() {
    if (!editTarget) return;
    if (!confirm(`¿Eliminar la mesa "${editTarget.table_number}"? Esta acción no se puede deshacer.`)) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/v1/admin/tables/${editTarget.id}`);
      setTables((prev) => prev.filter((t) => t.id !== editTarget.id));
      closeModal();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  }

  async function handleSave() {
    if (!venue) return;
    setFormError(null);
    if (!form.table_number.trim()) return setFormError("El número de mesa es requerido");
    if (!form.capacity || isNaN(Number(form.capacity))) return setFormError("Capacidad inválida");

    setSaving(true);
    try {
      if (modal === "create") {
        const created = await apiPost<Table>("/api/v1/admin/tables", {
          venue_id: venue.id,
          table_number: form.table_number.trim(),
          table_type: form.table_type.trim() || null,
          capacity: Number(form.capacity),
          min_spend: Number(form.min_spend) || 0,
        });
        setTables((prev) => [...prev, created]);
      } else if (modal === "edit" && editTarget) {
        const updated = await apiPut<Table>(`/api/v1/admin/tables/${editTarget.id}`, {
          table_number: form.table_number.trim(),
          table_type: form.table_type.trim() || null,
          capacity: Number(form.capacity),
          min_spend: Number(form.min_spend) || 0,
          is_active: form.is_active,
        });
        setTables((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      }
      closeModal();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-bold text-white">Mesas</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Configuración del venue</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg hover:bg-zinc-200 transition-colors"
        >
          + Nueva mesa
        </button>
      </div>

      {/* Table list */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-white text-sm font-medium">Todas las mesas</h2>
          <span className="text-zinc-500 text-xs">{tables.length} total</span>
        </div>
        {loading ? (
          <div className="px-5 py-10 text-center text-zinc-500 text-sm">Cargando...</div>
        ) : tables.length === 0 ? (
          <div className="px-5 py-10 text-center text-zinc-500 text-sm">Sin mesas configuradas</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-wider">
                {(["table_number", "table_type", "capacity", "min_spend", "is_active"] as SortKey[]).map((key, i) => (
                  <th
                    key={key}
                    onClick={() => handleSort(key)}
                    className={`px-5 py-3 font-medium cursor-pointer hover:text-white transition-colors select-none ${i === 4 ? "text-left" : "text-left"}`}
                  >
                    {["Mesa", "Tipo", "Capacidad", "Mínimo", "Estado"][i]}
                    {sortIcon(key)}
                  </th>
                ))}
                <th className="text-right px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {sortedTables.map((t) => (
                <tr key={t.id} className="border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/20 transition-colors">
                  <td className="px-5 py-3 font-medium" style={{ color: typeColor(t.table_type) }}>
                    {t.table_number}
                  </td>
                  <td className="px-5 py-3 text-zinc-400">{t.table_type || "—"}</td>
                  <td className="px-5 py-3 text-zinc-400">{t.capacity} pax</td>
                  <td className="px-5 py-3 text-zinc-400">
                    {t.min_spend > 0 ? `$${t.min_spend.toLocaleString("es-MX")}` : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${t.is_active ? "text-emerald-400 bg-emerald-400/10" : "text-zinc-500 bg-zinc-500/10"}`}>
                      {t.is_active ? "Activa" : "Inactiva"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => openEdit(t)} className="text-zinc-400 hover:text-white text-xs transition-colors">
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Floor plan */}
      <FloorPlan tables={tables} />

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-white font-semibold">
                {modal === "create" ? "Nueva mesa" : "Editar mesa"}
              </h3>
              <button onClick={closeModal} className="text-zinc-500 hover:text-white transition-colors text-lg leading-none">×</button>
            </div>

            <div className="px-6 py-5 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="Número de mesa *">
                  <input
                    type="text"
                    value={form.table_number}
                    onChange={(e) => setField("table_number", e.target.value)}
                    placeholder="ej. VIP-01"
                    className={inputCls}
                  />
                </Field>
                <Field label="Tipo de mesa">
                  <select
                    value={form.table_type}
                    onChange={(e) => setField("table_type", e.target.value)}
                    className={inputCls}
                  >
                    <option value="">— Seleccionar —</option>
                    <option value="Dance Floor">Dance Floor</option>
                    <option value="Mezzanine">Mezzanine</option>
                    <option value="VIP">VIP</option>
                    <option value="Standing VIP">Standing VIP</option>
                    <option value="2004 Suite">2004 Suite</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Capacidad (personas) *">
                  <input
                    type="number"
                    min={1}
                    value={form.capacity}
                    onChange={(e) => setField("capacity", e.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Consumo mínimo ($)">
                  <input
                    type="number"
                    min={0}
                    value={form.min_spend}
                    onChange={(e) => setField("min_spend", e.target.value)}
                    className={inputCls}
                  />
                </Field>
              </div>

              {modal === "edit" && (
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    onClick={() => setField("is_active", !form.is_active)}
                    className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${form.is_active ? "bg-emerald-600" : "bg-zinc-700"}`}
                  >
                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${form.is_active ? "translate-x-5" : "translate-x-1"}`} />
                  </div>
                  <span className="text-sm text-zinc-300">Mesa activa</span>
                </label>
              )}

              {formError && <p className="text-red-400 text-sm">{formError}</p>}
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-between gap-3">
              {modal === "edit" && (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="text-red-400 hover:text-red-300 text-sm transition-colors disabled:opacity-50"
                >
                  {deleting ? "Eliminando..." : "Eliminar mesa"}
                </button>
              )}
              <div className="flex gap-3 ml-auto">
                <button onClick={closeModal} className="text-zinc-400 hover:text-white text-sm transition-colors px-3 py-2">
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-white text-black text-sm font-semibold px-5 py-2 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50"
                >
                  {saving ? "Guardando..." : modal === "create" ? "Crear mesa" : "Guardar cambios"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-zinc-500 transition-colors";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-zinc-400 text-xs">{label}</label>
      {children}
    </div>
  );
}
