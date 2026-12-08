import { FolderOpen, FileText, ShieldCheck } from "lucide-react";

function App() {
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-[#173B63] px-8 py-5 text-white">
        <h1 className="text-xl font-semibold">ENDE | Registro Documental</h1>
        <p className="mt-1 text-sm text-slate-300">
          Plataforma de gestión documental institucional
        </p>
      </header>

      <section className="mx-auto max-w-7xl p-8">
        <h2 className="text-2xl font-semibold text-slate-800">
          Panel principal
        </h2>

        <p className="mt-2 text-slate-500">
          Bienvenido a la plataforma de gestión documental.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <DashboardCard
            icon={<FolderOpen size={28} />}
            title="Expedientes"
            description="Administración de expedientes institucionales."
          />

          <DashboardCard
            icon={<FileText size={28} />}
            title="Documentos"
            description="Consulta y administración documental."
          />

          <DashboardCard
            icon={<ShieldCheck size={28} />}
            title="Seguridad"
            description="Acceso institucional y permisos."
          />
        </div>
      </section>
    </main>
  );
}

function DashboardCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 text-[#087E83]">{icon}</div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </article>
  );
}

export default App;
