const InvalidTokenScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
    <div className="text-5xl mb-4">⛔</div>
    <h1 className="text-xl font-bold text-white mb-2">Link inválido o expirado</h1>
    <p className="text-zinc-400 text-sm">
      Este enlace ya no es válido. Solicita un nuevo link al administrador.
    </p>
  </div>
);

export default InvalidTokenScreen;
