import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  FileType,
  FolderKanban,
  GitBranch,
  HardDrive,
  Layers,
  RefreshCw,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Tags,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { CamposDocumentoTab } from "../components/CamposDocumentoTab";
import { EspecialidadesTab } from "../components/EspecialidadesTab";
import { EsquemaCodificacionTab } from "../components/EsquemaCodificacionTab";
import { EtapasTab } from "../components/EtapasTab";
import { FormatosArchivoTab } from "../components/FormatosArchivoTab";
import { MatrizCodificacionTab } from "../components/MatrizCodificacionTab";
import { PalabrasClaveTab } from "../components/PalabrasClaveTab";
import { ParametrosRepositorioTab } from "../components/ParametrosRepositorioTab";
import { PlantillasTab } from "../components/PlantillasTab";
import { TiposDocumentalesTab } from "../components/TiposDocumentalesTab";
import { usePlantillasQuery } from "../hooks/usePlantillas";
import {
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
} from "../hooks/useTiposDocumentales";

type CatalogoTabValue =
  | "tipos"
  | "especialidades"
  | "etapas"
  | "palabras-clave"
  | "formatos"
  | "matriz"
  | "esquema"
  | "campos"
  | "parametros"
  | "plantillas";

const VALID_TABS: readonly CatalogoTabValue[] = [
  "tipos",
  "especialidades",
  "etapas",
  "palabras-clave",
  "formatos",
  "matriz",
  "esquema",
  "campos",
  "parametros",
  "plantillas",
];

function parseTabParam(raw: string | null): CatalogoTabValue {
  if (raw && (VALID_TABS as readonly string[]).includes(raw)) {
    return raw as CatalogoTabValue;
  }
  return "tipos";
}

export function CatalogosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const queryClient = useQueryClient();

  const rawTab = searchParams.get("tab");
  const activeTab = parseTabParam(rawTab);

  const handleTabChange = (next: string) => {
    const tab = parseTabParam(next);
    setSearchParams(
      (prev) => {
        const updated = new URLSearchParams(prev);
        if (tab === "tipos") {
          updated.delete("tab");
        } else {
          updated.set("tab", tab);
        }
        return updated;
      },
      { replace: true },
    );
  };

  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const tiposQuery = useTiposDocumentalesQuery(false, canManageSecurity);
  const alertasQuery = useRetencionAlertasQuery(canManageSecurity);
  const plantillasQuery = usePlantillasQuery(false, canManageSecurity);

  const counts = useMemo(() => {
    const alertas = alertasQuery.data;
    const totalVencidos = alertas?.totalVencidos ?? 0;
    const totalProximos = alertas?.totalProximos ?? 0;
    return {
      tipos: tiposQuery.data?.length,
      plantillas: plantillasQuery.data?.length,
      totalVencidos,
      totalProximos,
      totalAlertas: totalVencidos + totalProximos,
    };
  }, [tiposQuery.data?.length, plantillasQuery.data?.length, alertasQuery.data]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ["catalogos"] });
    } finally {
      setTimeout(() => setIsRefreshing(false), 350);
    }
  };

  const requiredAdminRoles = miAccesoQuery.data?.requiredAdminRoles?.length
    ? miAccesoQuery.data.requiredAdminRoles
    : ["registro_admin"];

  return (
    <PageContainer className="space-y-3">
      <PageHeader
        title="Catálogos y Retención"
        description="Tipos documentales con sus políticas de retención y plantillas ACL."
        badge={
          canManageSecurity && !alertasQuery.isLoading ? (
            counts.totalAlertas > 0 ? (
              <button
                type="button"
                onClick={() => handleTabChange("tipos")}
                className={cn(
                  "inline-flex h-5.5 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors",
                  counts.totalVencidos > 0
                    ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400",
                )}
              >
                <AlertTriangle className="size-3" />
                <span className="tabular-nums">
                  {counts.totalAlertas} alerta(s)
                </span>
              </button>
            ) : (
              <Badge
                variant="outline"
                className="h-5.5 gap-1 border-emerald-500/30 bg-emerald-500/10 px-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 className="size-3" />
                Retención al día
              </Badge>
            )
          ) : undefined
        }
        actions={
          canManageSecurity ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
            >
              <RefreshCw
                className={cn("size-3.5", isRefreshing && "animate-spin")}
              />
              Actualizar
            </Button>
          ) : undefined
        }
      />

      {miAccesoQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-9 w-full max-w-md rounded-lg" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card className="gap-0 border-border/80 py-0">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="size-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Acceso restringido
              </p>
              <p className="text-xs text-muted-foreground">
                Solo cuentas administradoras pueden modificar los catálogos
                institucionales y políticas de retención.
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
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
          onValueChange={handleTabChange}
          className="space-y-3"
        >
          <div className="overflow-x-auto pb-0.5">
            <TabsList className="h-9 gap-0.5 rounded-lg bg-muted/70 p-0.5">
              <TabsTrigger value="tipos" className="gap-1.5 px-3 text-xs">
                <FileType className="size-3.5" />
                <span>Tipos y Retención</span>
                {typeof counts.tipos === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[10px] font-medium tabular-nums",
                      counts.totalVencidos > 0
                        ? "bg-destructive/15 text-destructive"
                        : counts.totalProximos > 0
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                          : "bg-background/80 text-muted-foreground",
                    )}
                  >
                    {counts.tipos}
                  </span>
                )}
              </TabsTrigger>

              <TabsTrigger value="especialidades" className="gap-1.5 px-3 text-xs">
                <Layers className="size-3.5" />
                <span>Especialidades</span>
              </TabsTrigger>

              <TabsTrigger value="etapas" className="gap-1.5 px-3 text-xs">
                <GitBranch className="size-3.5" />
                <span>Etapas</span>
              </TabsTrigger>

              <TabsTrigger value="palabras-clave" className="gap-1.5 px-3 text-xs">
                <Tags className="size-3.5" />
                <span>Palabras Clave</span>
              </TabsTrigger>

              <TabsTrigger value="formatos" className="gap-1.5 px-3 text-xs">
                <HardDrive className="size-3.5" />
                <span>Formatos</span>
              </TabsTrigger>

              <TabsTrigger value="matriz" className="gap-1.5 px-3 text-xs">
                <FileCode2 className="size-3.5" />
                <span>Matriz Codificación</span>
              </TabsTrigger>

              <TabsTrigger value="esquema" className="gap-1.5 px-3 text-xs">
                <FileCode2 className="size-3.5" />
                <span>Estructura Código</span>
              </TabsTrigger>

              <TabsTrigger value="campos" className="gap-1.5 px-3 text-xs">
                <SlidersHorizontal className="size-3.5" />
                <span>Campos y Metadatos</span>
              </TabsTrigger>

              <TabsTrigger value="parametros" className="gap-1.5 px-3 text-xs">
                <Settings2 className="size-3.5" />
                <span>Parámetros</span>
              </TabsTrigger>

              <TabsTrigger value="plantillas" className="gap-1.5 px-3 text-xs">
                <FolderKanban className="size-3.5" />
                <span>Plantillas ACL</span>
                {typeof counts.plantillas === "number" && (
                  <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                    {counts.plantillas}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="tipos" className="mt-0">
            <TiposDocumentalesTab />
          </TabsContent>

          <TabsContent value="especialidades" className="mt-0">
            <EspecialidadesTab />
          </TabsContent>

          <TabsContent value="etapas" className="mt-0">
            <EtapasTab />
          </TabsContent>

          <TabsContent value="palabras-clave" className="mt-0">
            <PalabrasClaveTab />
          </TabsContent>

          <TabsContent value="formatos" className="mt-0">
            <FormatosArchivoTab />
          </TabsContent>

          <TabsContent value="matriz" className="mt-0">
            <MatrizCodificacionTab />
          </TabsContent>

          <TabsContent value="esquema" className="mt-0">
            <EsquemaCodificacionTab />
          </TabsContent>

          <TabsContent value="campos" className="mt-0">
            <CamposDocumentoTab />
          </TabsContent>

          <TabsContent value="parametros" className="mt-0">
            <ParametrosRepositorioTab />
          </TabsContent>

          <TabsContent value="plantillas" className="mt-0">
            <PlantillasTab />
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}
