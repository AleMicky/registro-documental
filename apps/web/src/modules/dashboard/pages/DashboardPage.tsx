import { useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  Database,
  FileCheck2,
  FileSearch,
  FileText,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { useMiAccesoQuery } from "@/modules/seguridad/hooks/useAcceso";
import { DashboardCard } from "@/modules/dashboard/components/DashboardCard";
import { getDashboardResumen } from "@/modules/dashboard/services/dashboard.service";
import { DashboardCardHeader } from "@/modules/dashboard/components/dashboard-page/DashboardCardHeader";

export function DashboardPage() {
  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const resumenQuery = useQuery({
    queryKey: ["dashboard", "resumen"],
    queryFn: getDashboardResumen,
  });

  const resumen = resumenQuery.data;
  const totalDocumentos = resumen?.totals.documentos ?? 0;
  const activosDocumentos = resumen?.totals.documentosActivos ?? 0;
  const porcentajeActivos =
    totalDocumentos > 0
      ? Math.round((activosDocumentos / totalDocumentos) * 100)
      : 0;

  const confidencialidadItems = [
    ...(resumen?.documentosPorConfidencialidad ?? []),
  ].sort((a, b) => b.count - a.count);
  const totalConfidencialidad = confidencialidadItems.reduce(
    (acc, item) => acc + item.count,
    0,
  );

  const tipoItems = [...(resumen?.documentosPorTipo ?? [])]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const totalTipos = tipoItems.reduce((acc, item) => acc + item.count, 0);

  return (
    <PageContainer>
      <PageHeader
        title="Panel principal"
        description="Resumen operativo del repositorio documental y accesos rápidos."
        actions={
          <Button variant="outline" size="sm" asChild className="rounded-lg">
            <Link to="/buscar">
              <FileSearch className="mr-2 size-4" />
              Búsqueda global
            </Link>
          </Button>
        }
      />

      {resumenQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(resumenQuery.error)} />
      )}

      {/* KPIs operativos */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border/80">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Documentos registrados
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {resumenQuery.isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold tracking-tight tabular-nums">
                {totalDocumentos}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Fichas documentales indexadas
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Documentos activos
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <FileCheck2 className="size-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {resumenQuery.isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight tabular-nums">
                  {activosDocumentos}
                </span>
                {totalDocumentos > 0 && (
                  <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                    {porcentajeActivos}%
                  </span>
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Vigentes sobre el total registrado
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Volumen almacenado
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <Database className="size-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {resumenQuery.isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold tracking-tight tabular-nums">
                {formatBytes(resumen?.totals.tamanoTotalBytes ?? 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Espacio ocupado en Alfresco
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Accesos rápidos */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Accesos rápidos
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <DashboardCard
            to="/documentos"
            icon={<FileText className="size-5" />}
            title="Documentos"
            description="Explora espacios, fichas y control de versiones."
          />

          <DashboardCard
            to="/buscar"
            icon={<FileSearch className="size-5" />}
            title="Búsqueda Global"
            description="Búsqueda full-text (OCR) combinada con filtros."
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
      </div>

      {/* Desgloses y actividad reciente */}
      {resumen && (
        <DashboardCardHeader
          resumen={resumen}
          confidencialidadItems={confidencialidadItems}
          totalConfidencialidad={totalConfidencialidad}
          tipoItems={tipoItems}
          totalTipos={totalTipos}
          canManageSecurity={canManageSecurity}
        />
      )}
    </PageContainer>
  );
}
