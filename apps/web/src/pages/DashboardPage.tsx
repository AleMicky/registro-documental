import { FileText, FolderOpen, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function DashboardPage() {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-slate-800">Panel principal</h2>

      <p className="mt-2 text-slate-500">
        Bienvenido a la plataforma de gestión documental.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <DashboardCard
          to="/expedientes"
          icon={<FolderOpen size={28} />}
          title="Expedientes"
          description="Administración de expedientes institucionales."
        />

        <DashboardCard
          to="/documentos"
          icon={<FileText size={28} />}
          title="Documentos"
          description="Consulta y administración documental."
        />

        <DashboardCard
          to="/seguridad"
          icon={<ShieldCheck size={28} />}
          title="Seguridad"
          description="Acceso institucional y permisos."
        />
      </div>
    </section>
  );
}

function DashboardCard({
  to,
  icon,
  title,
  description,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      to={to}
      className="block rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-[#087E83]/40 hover:shadow-md"
    >
      <div className="mb-4 text-[#087E83]">{icon}</div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </Link>
  );
}
