import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h2 className="text-2xl font-semibold text-slate-800">
        Página no encontrada
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        La ruta solicitada no existe en la plataforma.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-[#173B63] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#173B63]/90"
      >
        Volver al panel principal
      </Link>
    </section>
  );
}
