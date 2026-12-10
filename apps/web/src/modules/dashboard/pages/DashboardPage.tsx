import { FileText, FolderOpen, ShieldCheck } from "lucide-react";
import { DashboardCard } from "../components/DashboardCard";

export function DashboardPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Panel principal
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bienvenido a la plataforma de gestión documental institucional.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <DashboardCard
          to="/expedientes"
          icon={<FolderOpen className="size-6" />}
          title="Expedientes"
          description="Administración de expedientes institucionales."
        />

        <DashboardCard
          to="/documentos"
          icon={<FileText className="size-6" />}
          title="Documentos"
          description="Consulta y administración documental."
        />

        <DashboardCard
          to="/seguridad"
          icon={<ShieldCheck className="size-6" />}
          title="Seguridad"
          description="Acceso institucional y permisos."
        />
      </div>
    </section>
  );
}
