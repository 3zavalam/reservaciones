type Props = {
  confirmationCode: string
}

const ConfirmationView = ({ confirmationCode }: Props) => (
  <div className="fixed inset-0 bg-black flex flex-col items-center justify-center px-6 text-center">
    {/* Ícono check */}
    <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mb-6">
      <svg
        className="w-10 h-10 text-green-500"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2.5}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </div>

    <h1 className="text-2xl font-bold text-white mb-8">¡Mesa Reservada!</h1>

    {/* Card con código */}
    <div className="bg-zinc-900 rounded-2xl px-10 py-6 mb-6 w-full max-w-xs">
      <p className="text-xs text-zinc-400 mb-2 uppercase tracking-widest">Código de confirmación</p>
      <p className="text-4xl font-mono font-bold text-green-400">{confirmationCode}</p>
    </div>

    <p className="text-sm text-zinc-400 max-w-xs">
      Toma captura de pantalla y muéstrala en la puerta al llegar.
    </p>
  </div>
)

export default ConfirmationView
