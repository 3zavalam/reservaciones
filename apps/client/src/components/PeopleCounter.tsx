type Props = {
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
}

const PeopleCounter = ({ value, min = 1, max, onChange }: Props) => (
  <div className="flex items-center gap-4">
    <button
      type="button"
      onClick={() => onChange(Math.max(min, value - 1))}
      disabled={value <= min}
      className="w-9 h-9 rounded-full bg-zinc-700 flex items-center justify-center text-white text-lg font-bold disabled:opacity-40 active:bg-zinc-600"
    >
      −
    </button>
    <span className="w-6 text-center text-white font-semibold text-lg">{value}</span>
    <button
      type="button"
      onClick={() => onChange(Math.min(max, value + 1))}
      disabled={value >= max}
      className="w-9 h-9 rounded-full bg-zinc-700 flex items-center justify-center text-white text-lg font-bold disabled:opacity-40 active:bg-zinc-600"
    >
      +
    </button>
  </div>
)

export default PeopleCounter
