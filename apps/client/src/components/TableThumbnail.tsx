import type { Table } from "../types"

type Props = {
  tables: Table[]
  color: string
}

const TableThumbnail = ({ tables, color }: Props) => {
  return (
    <div className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-zinc-900">
      <img
        src="/plano.png"
        alt="plano"
        className="absolute inset-0 w-full h-full object-cover opacity-60"
      />
      {tables.map((table) => (
        <div
          key={table.id}
          className="absolute rounded-full"
          style={{
            backgroundColor: color,
            width: `${table.radius ?? 2}%`,
            height: `${table.radius ?? 2}%`,
            left: `${table.pos_x}%`,
            top: `${table.pos_y}%`,
            transform: "translate(-50%, -50%)",
            opacity: table.available ? 1 : 0.4,
          }}
        />
      ))}
    </div>
  )
}

export default TableThumbnail
