import { useEffect, useState, useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { fetchReservations, patchReservation } from "../lib/api";
import type { Reservation, ReservationStatus } from "../types";
import ReservationCard from "../components/ReservationCard";
import InvalidTokenScreen from "../components/InvalidTokenScreen";

type PageState = "loading" | "invalid" | "ready";

const RPPage = () => {
  const { venue_id } = useParams<{ venue_id: string }>();
  const [searchParams] = useSearchParams();
  const date = searchParams.get("date") ?? "";
  const token = searchParams.get("token") ?? "";

  const [pageState, setPageState] = useState<PageState>("loading");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [tableTypeFilter, setTableTypeFilter] = useState("all");

  useEffect(() => {
    if (!venue_id || !date || !token) {
      setPageState("invalid");
      return;
    }
    fetchReservations(venue_id, date, token)
      .then((data) => {
        setReservations(data);
        setPageState("ready");
      })
      .catch(() => setPageState("invalid"));
  }, [venue_id, date, token]);

  const tableTypes = useMemo(() => {
    const types = new Set(reservations.map((r) => r.tables?.table_type).filter(Boolean));
    return Array.from(types) as string[];
  }, [reservations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      const matchesSearch =
        !q ||
        r.customer_name.toLowerCase().includes(q) ||
        r.confirmation_code.toLowerCase().includes(q);
      const matchesType =
        tableTypeFilter === "all" || r.tables?.table_type === tableTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [reservations, search, tableTypeFilter]);

  const handleAction = async (id: string, status: ReservationStatus) => {
    setActionLoading(id);
    try {
      const updated = await patchReservation(id, status, token);
      setReservations((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
    } catch {
      // no-op — keep current state
    } finally {
      setActionLoading(null);
    }
  };

  if (pageState === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-zinc-400 text-sm">Cargando...</p>
      </div>
    );
  }

  if (pageState === "invalid") {
    return <InvalidTokenScreen />;
  }

  const pending = filtered.filter((r) => r.status === "pending");
  const done = filtered.filter((r) => r.status !== "pending");

  return (
    <div className="min-h-screen px-4 py-6 max-w-lg mx-auto">
      <div className="mb-5">
        <p className="text-zinc-500 text-xs mb-1 capitalize">
          {date
            ? new Date(date + "T12:00:00").toLocaleDateString("es-MX", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })
            : ""}
        </p>
        <h1 className="text-white text-xl font-bold">Reservaciones</h1>
        <p className="text-zinc-400 text-sm mt-1">
          {reservations.length} reserva{reservations.length !== 1 ? "s" : ""} en total
        </p>
      </div>

      {/* Búsqueda */}
      <input
        type="search"
        placeholder="Buscar nombre o código..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm placeholder-zinc-500 outline-none focus:border-zinc-500 mb-3"
      />

      {/* Filtro por tipo de mesa */}
      {tableTypes.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 mb-5">
          <button
            onClick={() => setTableTypeFilter("all")}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tableTypeFilter === "all"
                ? "bg-white text-black"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            Todos
          </button>
          {tableTypes.map((type) => (
            <button
              key={type}
              onClick={() => setTableTypeFilter(type)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                tableTypeFilter === type
                  ? "bg-white text-black"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      )}

      {pending.length > 0 && (
        <section className="mb-6">
          <h2 className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-3">
            Pendientes ({pending.length})
          </h2>
          <div className="flex flex-col gap-3">
            {pending.map((r) => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onAction={handleAction}
                loading={actionLoading === r.id}
              />
            ))}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-3">
            Registradas ({done.length})
          </h2>
          <div className="flex flex-col gap-3">
            {done.map((r) => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onAction={handleAction}
                loading={actionLoading === r.id}
              />
            ))}
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <p className="text-zinc-500 text-sm text-center mt-16">
          {reservations.length === 0 ? "No hay reservaciones para esta fecha." : "Sin resultados."}
        </p>
      )}
    </div>
  );
};

export default RPPage;
