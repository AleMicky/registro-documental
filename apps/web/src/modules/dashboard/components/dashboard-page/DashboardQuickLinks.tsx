import {
  ClipboardList,
  FileSearch,
  FileSpreadsheet,
  FileText,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import { DashboardCard } from "../DashboardCard";

export function DashboardQuickLinks({
  canManageSecurity,
}: {
  canManageSecurity: boolean;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Accesos rápidos
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          to="/documentos"
          icon={<FileText className="size-5" />}
          title="Documentos"
          description="Explora espacios, fichas y control de versiones."
        />
        <DashboardCard
          to="/buscar"
          icon={<FileSearch className="size-5" />}
          title="Búsqueda global"
          description="Búsqueda full-text (OCR) combinada con filtros."
        />
        <DashboardCard
          to="/carga-masiva"
          icon={<FileSpreadsheet className="size-5" />}
          title="Carga masiva"
          description="Registra varios documentos desde una planilla."
        />
        {canManageSecurity && (
          <>
            <DashboardCard
              to="/repositorio"
              icon={<HardDrive className="size-5" />}
              title="Repositorio Alfresco"
              description="Sitios, miembros, permisos ACL y papelera."
            />
            <DashboardCard
              to="/seguridad"
              icon={<ShieldCheck className="size-5" />}
              title="Seguridad"
              description="Usuarios, roles y grupos sincronizados."
            />
            <DashboardCard
              to="/auditoria"
              icon={<ClipboardList className="size-5" />}
              title="Auditoría"
              description="Bitácora de accesos y cambios institucionales."
            />
          </>
        )}
      </div>
    </section>
  );
}
