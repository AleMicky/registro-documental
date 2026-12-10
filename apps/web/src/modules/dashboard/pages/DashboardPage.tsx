import { FileText, FolderOpen, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common";
import { DashboardCard } from "../components/DashboardCard";

export function DashboardPage() {
  return (
    <section className="space-y-6">
      <PageHeader
        title="Panel principal"
        description="Bienvenido a la plataforma de gestión documental institucional."
      />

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
