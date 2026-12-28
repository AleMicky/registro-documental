import { Database, FileCheck2, FileText, FolderKanban } from "lucide-react";
import { formatBytes } from "@/lib/format";
import type { DashboardResumenResponse } from "../../services/dashboard.service";
import { busquedaHref } from "../../utils/busqueda-href";
import { KpiCard } from "./KpiCard";

interface DashboardKpisProps {
  resumen?: DashboardResumenResponse;
  isLoading: boolean;
}

export function DashboardKpis({ resumen, isLoading }: DashboardKpisProps) {
  const totals = resumen?.totals;
  const total = totals?.documentos ?? 0;
  const activos = totals?.documentosActivos ?? 0;
  const porcentaje = total > 0 ? Math.round((activos / total) * 100) : 0;
  // Sin datos (error) se muestra un guion para no aparentar un repositorio vacío.
  const valor = (texto: string | number) => (totals ? texto : "—");

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Documentos registrados"
        value={valor(total)}
        hint="Fichas documentales indexadas"
        icon={<FileText className="size-4" />}
        iconClassName="bg-primary/10 text-primary"
        isLoading={isLoading}
        to={busquedaHref()}
      />
      <KpiCard
        label="Documentos activos"
        value={valor(activos)}
        hint={`${porcentaje}% del total registrado`}
        icon={<FileCheck2 className="size-4" />}
        iconClassName="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        isLoading={isLoading}
      />
      <KpiCard
        label="Expedientes"
        value={valor(totals?.expedientes ?? 0)}
        hint="Accesibles para tu cuenta"
        icon={<FolderKanban className="size-4" />}
        iconClassName="bg-sky-500/12 text-sky-600 dark:text-sky-400"
        isLoading={isLoading}
      />
      <KpiCard
        label="Volumen almacenado"
        value={valor(formatBytes(totals?.tamanoTotalBytes ?? 0))}
        hint="Espacio ocupado en Alfresco"
        icon={<Database className="size-4" />}
        iconClassName="bg-amber-500/12 text-amber-600 dark:text-amber-400"
        isLoading={isLoading}
      />
    </div>
  );
}
