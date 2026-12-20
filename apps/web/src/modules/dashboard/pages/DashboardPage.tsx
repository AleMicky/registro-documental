import { useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  Database,
  FileCheck2,
  FileSearch,
  FileText,
  FolderOpen,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import { ErrorAlert, PageHeader, StatusBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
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
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
  type DocumentoConfidencialidad,
} from "@/modules/documentos";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { DashboardCard } from "../components/DashboardCard";
import { getDashboardResumen } from "../services/dashboard.service";

export function DashboardPage() {
  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const resumenQuery = useQuery({
    queryKey: ["dashboard", "resumen"],
    queryFn: getDashboardResumen,
  });

  const resumen = resumenQuery.data;

  return (
    <section className="space-y-6">
      <PageHeader
        title="Panel principal"
        description="Resumen operativo del repositorio documental y accesos rápidos."
        badge={<AlfrescoStatusBadge />}
      />

      {resumenQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(resumenQuery.error)} />
      )}

      {/* KPIs reales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Expedientes
            </CardTitle>
            <FolderOpen className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {resumenQuery.isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {resumen?.totals.expedientes ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Documentos registrados
            </CardTitle>
            <FileText className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {resumenQuery.isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {resumen?.totals.documentos ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Documentos activos
            </CardTitle>
            <FileCheck2 className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {resumenQuery.isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {resumen?.totals.documentosActivos ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Volumen almacenado
            </CardTitle>
            <Database className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {resumenQuery.isLoading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <div className="text-2xl font-bold">
                {formatBytes(resumen?.totals.tamanoTotalBytes ?? 0)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Accesos rápidos */}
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
          description="Explora espacios, fichas y control de versiones."
        />

        <DashboardCard
          to="/buscar"
          icon={<FileSearch className="size-6" />}
          title="Búsqueda Global"
          description="Búsqueda full-text (OCR) combinada con filtros."
        />

        {canManageSecurity && (
          <>
            <DashboardCard
              to="/repositorio"
              icon={<HardDrive className="size-6" />}
              title="Repositorio Alfresco"
              description="Sitios, miembros, permisos ACL y papelera."
            />

            <DashboardCard
              to="/seguridad"
              icon={<ShieldCheck className="size-6" />}
              title="Seguridad"
              description="Usuarios, roles y grupos sincronizados."
            />

            <DashboardCard
              to="/auditoria"
              icon={<ClipboardList className="size-6" />}
              title="Auditoría"
              description="Bitácora de accesos y cambios institucionales."
            />
          </>
        )}
      </div>

      {/* Desgloses y actividad reciente */}
      {resumen && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Documentos recientes</CardTitle>
              <CardDescription>
                Últimos registros accesibles para tu cuenta
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {resumen.recentDocumentos.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Aún no hay documentos registrados.
                </p>
              ) : (
                resumen.recentDocumentos.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-start justify-between gap-3 rounded-md border p-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium">{doc.titulo}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {doc.codigo ? `${doc.codigo} · ` : ""}
                        {doc.area ?? "Sin área"} · por {doc.creadoPor}
                      </p>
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
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Distribución por clasificación y áreas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Por confidencialidad
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {resumen.documentosPorConfidencialidad.map((item) => (
                      <Badge key={item.key} variant="secondary">
                        {item.key in DOCUMENTO_CONFIDENCIALIDAD_LABELS
                          ? DOCUMENTO_CONFIDENCIALIDAD_LABELS[
                              item.key as DocumentoConfidencialidad
                            ]
                          : "Sin clasificar"}
                        : {item.count}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Principales áreas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {resumen.documentosPorArea.map((item) => (
                      <Badge key={item.key} variant="outline">
                        {item.key}: {item.count}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {canManageSecurity && resumen.recentAuditoria.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Actividad reciente de auditoría
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {resumen.recentAuditoria.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-medium">{log.usuario}</span>{" "}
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
                      <span className="shrink-0 text-[11px] text-muted-foreground">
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
    </section>
  );
}
