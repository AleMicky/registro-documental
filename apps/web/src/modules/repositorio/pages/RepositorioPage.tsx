import {
  Activity,
  Boxes,
  Building2,
  FolderLock,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { BusquedaAftsTab } from "../components/BusquedaAftsTab";
import { CarpetasPermisosTab } from "../components/CarpetasPermisosTab";
import { ModelosYRecursosTab } from "../components/ModelosYRecursosTab";
import { PapeleraTab } from "../components/PapeleraTab";
import { SistemaTab } from "../components/SistemaTab";
import { SitiosTab } from "../components/SitiosTab";
import { useAutoridadesQuery } from "../hooks/useAutoridades";
import { usePapeleraQuery } from "../hooks/usePapelera";
import { useSistemaEstadoQuery } from "../hooks/useSistema";
import { useSitiosQuery } from "../hooks/useSitios";
import type { RepositorioSitio } from "../types/sitios.types";

type RepositorioTabValue =
  | "sitios"
  | "permisos"
  | "busqueda"
  | "modelos"
  | "papelera"
  | "sistema";

export function RepositorioPage() {
  const [activeTab, setActiveTab] = useState<RepositorioTabValue>("sitios");
  const [selectedFolderFromSite, setSelectedFolderFromSite] = useState<{
    nodeId: string;
    name: string;
    label: string;
    canRenameOrDelete: boolean;
  } | null>(null);

  const miAccesoQuery = useMiAccesoQuery();
  const canManageRepository = miAccesoQuery.data?.canManageSecurity ?? false;

  const autoridadesQuery = useAutoridadesQuery(canManageRepository);
  const sitiosSummaryQuery = useSitiosQuery(undefined, canManageRepository);
  const papeleraSummaryQuery = usePapeleraQuery(0, 100, canManageRepository);
  const sistemaSummaryQuery = useSistemaEstadoQuery(canManageRepository);

  const totalSitios = sitiosSummaryQuery.data?.items.length;
  const totalPapelera = papeleraSummaryQuery.data?.items.length;

  const systemOverallStatus = useMemo<"up" | "degraded" | "down" | null>(() => {
    const services = sistemaSummaryQuery.data?.services;
    if (!services) return null;
    const list = Object.values(services);
    if (list.some((s) => s.status === "down")) return "down";
    if (list.some((s) => s.status === "degraded")) return "degraded";
    return "up";
  }, [sistemaSummaryQuery.data?.services]);

  const handleInspectSitePermissions = (site: RepositorioSitio) => {
    if (!site.documentLibraryId) return;
    setSelectedFolderFromSite({
      nodeId: site.documentLibraryId,
      name: "documentLibrary",
      label: site.title,
      canRenameOrDelete: false,
    });
    setActiveTab("permisos");
  };

  const requiredAdminRoles = miAccesoQuery.data?.requiredAdminRoles?.length
    ? miAccesoQuery.data.requiredAdminRoles
    : ["registro_admin"];

  return (
    <PageContainer className="space-y-3 sm:space-y-4">
      <PageHeader
        title="Repositorio Alfresco"
        description="Sitios colaborativos, estructura de carpetas, permisos ACL, papelera y salud operativa."
        badge={canManageRepository ? <AlfrescoStatusBadge /> : undefined}
      />

      {miAccesoQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-9 w-full max-w-xl rounded-lg" />
          <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
            <Skeleton className="h-[460px] w-full rounded-xl" />
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-[350px] w-full rounded-xl" />
            </div>
          </div>
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageRepository ? (
        <Card className="gap-0 border-border/80 py-0">
          <CardContent className="flex items-start gap-3.5 p-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="size-4.5" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-foreground">
                Acceso restringido a administradores
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Tu cuenta no tiene permisos administrativos para gestionar
                sitios, ACLs o la papelera del repositorio Alfresco.
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-muted-foreground">
                  Roles requeridos:
                </span>
                {requiredAdminRoles.map((role) => (
                  <Badge
                    key={role}
                    variant="outline"
                    className="h-5 font-mono text-[10px] font-medium"
                  >
                    {role}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as RepositorioTabValue)}
          className="space-y-3"
        >
          <div className="overflow-x-auto pb-0.5">
            <TabsList className="h-9 gap-0.5 rounded-lg bg-muted/70 p-0.5">
              <TabsTrigger value="sitios" className="gap-1.5 px-3 text-xs">
                <Building2 className="size-3.5" />
                <span>Sitios y Miembros</span>
                {typeof totalSitios === "number" && (
                  <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                    {totalSitios}
                  </span>
                )}
              </TabsTrigger>

              <TabsTrigger value="permisos" className="gap-1.5 px-3 text-xs">
                <FolderLock className="size-3.5" />
                <span>Explorador, ACL y Metadatos</span>
              </TabsTrigger>

              <TabsTrigger value="busqueda" className="gap-1.5 px-3 text-xs">
                <Search className="size-3.5" />
                <span>Búsqueda AFTS</span>
              </TabsTrigger>

              <TabsTrigger value="modelos" className="gap-1.5 px-3 text-xs">
                <Boxes className="size-3.5" />
                <span>Modelos y Recursos</span>
              </TabsTrigger>

              <TabsTrigger value="papelera" className="gap-1.5 px-3 text-xs">
                <Trash2 className="size-3.5" />
                <span>Papelera</span>
                {typeof totalPapelera === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[10px] font-medium tabular-nums",
                      totalPapelera > 0
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : "bg-background/80 text-muted-foreground",
                    )}
                  >
                    {totalPapelera}
                  </span>
                )}
              </TabsTrigger>

              <TabsTrigger value="sistema" className="gap-1.5 px-3 text-xs">
                <Activity className="size-3.5" />
                <span>Estado del Sistema</span>
                {systemOverallStatus && (
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      systemOverallStatus === "up" && "bg-emerald-500",
                      systemOverallStatus === "degraded" && "bg-amber-500",
                      systemOverallStatus === "down" && "bg-destructive",
                    )}
                    aria-label={
                      systemOverallStatus === "up"
                        ? "Servicios operativos"
                        : systemOverallStatus === "degraded"
                          ? "Servicios degradados"
                          : "Servicio fuera de línea"
                    }
                  />
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="sitios" className="mt-0">
            <SitiosTab
              autoridades={autoridadesQuery.data}
              onInspectPermissions={handleInspectSitePermissions}
            />
          </TabsContent>

          <TabsContent value="permisos" className="mt-0">
            <CarpetasPermisosTab
              autoridades={autoridadesQuery.data}
              initialFolder={selectedFolderFromSite}
            />
          </TabsContent>

          <TabsContent value="busqueda" className="mt-0">
            <BusquedaAftsTab />
          </TabsContent>

          <TabsContent value="modelos" className="mt-0">
            <ModelosYRecursosTab />
          </TabsContent>

          <TabsContent value="papelera" className="mt-0">
            <PapeleraTab />
          </TabsContent>

          <TabsContent value="sistema" className="mt-0">
            <SistemaTab />
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}
