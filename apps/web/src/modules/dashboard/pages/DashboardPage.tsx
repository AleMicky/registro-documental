import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ClipboardList,
  Database,
  FileCheck2,
  FileSearch,
  FileText,
  FolderOpen,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  ErrorAlert,
  PageContainer,
  PageHeader,
  StatusBadge,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
  type DocumentoConfidencialidad,
} from "@/modules/documentos";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { DashboardCard } from "../components/DashboardCard";
import { getDashboardResumen } from "../services/dashboard.service";

const BAR_COLORS = [
  "bg-chart-1",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-2",
  "bg-chart-5",
];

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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/80">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Expedientes
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderOpen className="size-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {resumenQuery.isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold tracking-tight tabular-nums">
                {resumen?.totals.expedientes ?? 0}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Registrados en plataforma
            </p>
          </CardContent>
        </Card>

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
        <div className="grid gap-4 md:grid-cols-3">
          <DashboardCard
            to="/expedientes"
            icon={<FolderOpen className="size-5" />}
            title="Expedientes"
            description="Administración de expedientes institucionales."
          />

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
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-border/80">
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
              <div className="space-y-1">
                <CardTitle className="text-base">
                  Documentos recientes
                </CardTitle>
                <CardDescription>
                  Últimos registros accesibles para tu cuenta
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="-mr-2 h-8 text-xs text-muted-foreground hover:text-foreground"
              >
                <Link to="/documentos">
                  Ver todos
                  <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {resumen.recentDocumentos.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border/80 py-8 text-center text-xs text-muted-foreground">
                  Aún no hay documentos registrados.
                </p>
              ) : (
                resumen.recentDocumentos.map((doc) => (
                  <Link
                    key={doc.id}
                    to="/documentos"
                    className="group flex items-start justify-between gap-3 rounded-lg border border-border/75 bg-background/60 p-3 transition-colors hover:border-primary/35 hover:bg-accent/40"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-medium text-foreground">
                          {doc.titulo}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {doc.codigo ? `${doc.codigo} · ` : ""}
                          {doc.tipoDocumental ?? "Sin tipo"} · por{" "}
                          {doc.creadoPor}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        v{doc.versionLabel}
                      </Badge>
                      <StatusBadge
                        value={doc.estado}
                        labels={DOCUMENTO_ESTADO_LABELS}
                        variants={DOCUMENTO_ESTADO_VARIANTS}
                      />
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Distribución por clasificación y tipos
                </CardTitle>
                <CardDescription>
                  Proporción de documentos según confidencialidad y tipo
                  documental
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Por confidencialidad
                  </p>
                  {confidencialidadItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Sin datos disponibles.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {confidencialidadItems.map((item, idx) => {
                        const pct =
                          totalConfidencialidad > 0
                            ? Math.round(
                                (item.count / totalConfidencialidad) * 100,
                              )
                            : 0;
                        const label =
                          item.key in DOCUMENTO_CONFIDENCIALIDAD_LABELS
                            ? DOCUMENTO_CONFIDENCIALIDAD_LABELS[
                                item.key as DocumentoConfidencialidad
                              ]
                            : "Sin clasificar";

                        return (
                          <div key={item.key} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-foreground">
                                {label}
                              </span>
                              <span className="text-muted-foreground tabular-nums">
                                {item.count}{" "}
                                <span className="text-[11px]">({pct}%)</span>
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                                style={{ width: `${Math.max(pct, 2)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 border-t border-border/70 pt-4">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Principales tipos documentales
                  </p>
                  {tipoItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Sin tipos asignados aún.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {tipoItems.map((item) => {
                        const pct =
                          totalTipos > 0
                            ? Math.round((item.count / totalTipos) * 100)
                            : 0;

                        return (
                          <div key={item.key} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="truncate font-medium text-foreground">
                                {item.key}
                              </span>
                              <span className="shrink-0 text-muted-foreground tabular-nums">
                                {item.count}{" "}
                                <span className="text-[11px]">({pct}%)</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-primary/80 transition-all duration-300"
                                style={{ width: `${Math.max(pct, 2)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {canManageSecurity && resumen.recentAuditoria.length > 0 && (
              <Card className="border-border/80">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                  <CardTitle className="text-base">
                    Actividad reciente de auditoría
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    asChild
                    className="-mr-2 h-8 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Link to="/auditoria">
                      Ver bitácora
                      <ArrowRight className="ml-1 size-3.5" />
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2">
                  {resumen.recentAuditoria.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-background/60 px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-medium text-foreground">
                          {log.usuario}
                        </span>{" "}
                        <Badge
                          variant="outline"
                          className="mx-1 font-mono text-[10px]"
                        >
                          {log.accion}
                        </Badge>
                        <span className="text-muted-foreground">
                          {log.recursoNombre ?? ""}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
