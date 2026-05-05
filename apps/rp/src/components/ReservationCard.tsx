import type { Reservation, ReservationStatus } from "../types";
import { STATUS_LABEL } from "@antros/types";

interface Props {
  reservation: Reservation;
  onAction: (id: string, status: ReservationStatus) => void;
  loading: boolean;
}

const STATUS_BADGE: Record<string, string> = {
  arrived: "bg-green-800 text-green-200",
  no_show: "bg-red-900 text-red-200",
};

const ReservationCard = ({ reservation, onAction, loading }: Props) => {
  const { id, confirmation_code, customer_name, tables, occupants, status } = reservation;
  const tableType = tables?.table_type ?? "—";
  const isPending = status === "pending";

  return (
    <div className="bg-zinc-900 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-xs font-mono text-zinc-400">{confirmation_code}</span>
          <h2 className="text-white font-semibold text-base leading-tight">{customer_name}</h2>
        </div>
        {!isPending && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${STATUS_BADGE[status]}`}>
            {STATUS_LABEL[status]}
          </span>
        )}
      </div>

      <div className="flex gap-4 text-sm text-zinc-400">
        <span>{tableType}</span>
        <span>·</span>
        <span>{occupants} {occupants === 1 ? "persona" : "personas"}</span>
      </div>

      {isPending && (
        <div className="flex gap-2 mt-1">
          <button
            onClick={() => onAction(id, "arrived")}
            disabled={loading}
            className="flex-1 bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white font-semibold py-2 rounded-lg text-sm transition-colors"
          >
            Llegó
          </button>
          <button
            onClick={() => onAction(id, "no_show")}
            disabled={loading}
            className="flex-1 bg-red-800 hover:bg-red-700 disabled:opacity-50 text-white font-semibold py-2 rounded-lg text-sm transition-colors"
          >
            No Show
          </button>
        </div>
      )}
    </div>
  );
};

export default ReservationCard;
