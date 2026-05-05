import type { TableGroup } from "../types"

type Props = {
  group: TableGroup
  onSelect: (group: TableGroup) => void
}

const TableListItem = ({ group, onSelect }: Props) => {
  const disabled = group.available.length === 0

  return (
    <button
      onClick={() => !disabled && onSelect(group)}
      disabled={disabled}
      className={`w-full flex items-center justify-between px-4 py-4 border-b border-white/10 text-left transition-colors ${
        disabled ? "opacity-40 cursor-not-allowed" : "hover:bg-white/5 active:bg-white/10"
      }`}
    >
      <div>
        <p className="font-semibold text-white">{group.table_type}</p>
        <p className="text-sm mt-0.5 text-zinc-400">
          Consumo mín. ${group.min_spend.toLocaleString("es-MX")}
        </p>
      </div>
      <p className={`text-xs font-medium ${
        group.available.length === 0
          ? "text-zinc-500"
          : group.available.length === 1
          ? "text-yellow-400"
          : "text-green-400"
      }`}>
        {group.available.length === 0
          ? "AGOTADO"
          : group.available.length === 1
          ? "ÚLTIMA DISPONIBLE"
          : "DISPONIBLE"}
      </p>
    </button>
  )
}

export default TableListItem
