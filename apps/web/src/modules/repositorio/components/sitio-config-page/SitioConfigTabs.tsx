import type { SitioTabValue } from "@/modules/repositorio/components/sitio-config-page/SitioConfigPage.shared";
import type { RepositorioSitio } from "@/modules/repositorio/types/sitios.types";
import type { UseQueryResult } from "@tanstack/react-query";
import type { RepositorioAutoridadesResponse } from "@/modules/repositorio/types/autoridades.types";
import type { SitioConfigDetalle } from "@/modules/repositorio/types/sitio-config.types";
import {
  FileCode2,
  FolderLock,
  Library,
  Mail,
  Settings2,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { SitioCarpetasTab } from "@/modules/repositorio/components/SitioCarpetasTab";
import { SitioCatalogosTab } from "@/modules/repositorio/components/SitioCatalogosTab";
import { SitioEstructuraCodigoTab } from "@/modules/repositorio/components/SitioEstructuraCodigoTab";
import { SitioMetadatosTab } from "@/modules/repositorio/components/SitioMetadatosTab";
import { SitioMiembrosPanel } from "@/modules/repositorio/components/SitioMiembrosPanel";
import { SitioNotificacionesTab } from "@/modules/repositorio/components/SitioNotificacionesTab";
import { SitioParametrosTab } from "@/modules/repositorio/components/SitioParametrosTab";

interface SitioConfigTabsProps {
  activeTab: SitioTabValue;
  handleTabChange: (value: string) => void;
  totalMiembros: number;
  sitio: RepositorioSitio;
  autoridadesQuery: UseQueryResult<RepositorioAutoridadesResponse, Error>;
  configQuery: UseQueryResult<SitioConfigDetalle, Error>;
}

export function SitioConfigTabs({
  activeTab,
  handleTabChange,
  totalMiembros,
  sitio,
  autoridadesQuery,
  configQuery,
}: SitioConfigTabsProps) {
  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="min-w-0 space-y-3"
    >
      <div className="overflow-x-auto pb-0.5">
        <TabsList className="inline-flex h-9 w-max gap-0.5 rounded-lg bg-muted/70 p-0.5">
          <TabsTrigger value="carpetas" className="gap-1.5 px-3 text-xs">
            <FolderLock className="size-3.5" />
            Carpetas y ACL
          </TabsTrigger>
          <TabsTrigger value="miembros" className="gap-1.5 px-3 text-xs">
            <Users className="size-3.5" />
            Miembros
            <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
              {totalMiembros}
            </span>
          </TabsTrigger>
          <TabsTrigger value="metadatos" className="gap-1.5 px-3 text-xs">
            <SlidersHorizontal className="size-3.5" />
            Metadatos del Sitio
          </TabsTrigger>
          <TabsTrigger value="catalogos" className="gap-1.5 px-3 text-xs">
            <Library className="size-3.5" />
            Catálogos del Sitio
          </TabsTrigger>
          <TabsTrigger value="estructura" className="gap-1.5 px-3 text-xs">
            <FileCode2 className="size-3.5" />
            Estructura Código
          </TabsTrigger>
          <TabsTrigger value="parametros" className="gap-1.5 px-3 text-xs">
            <Settings2 className="size-3.5" />
            Parámetros y Correlativos
          </TabsTrigger>
          <TabsTrigger value="notificaciones" className="gap-1.5 px-3 text-xs">
            <Mail className="size-3.5" />
            Correo y Notificaciones
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="carpetas" className="mt-0 min-w-0">
        <SitioCarpetasTab
          key={sitio.id}
          sitio={sitio}
          autoridades={autoridadesQuery.data}
        />
      </TabsContent>

      <TabsContent value="miembros" className="mt-0 min-w-0">
        <SitioMiembrosPanel
          key={sitio.id}
          sitio={sitio}
          autoridades={autoridadesQuery.data}
        />
      </TabsContent>

      <TabsContent value="metadatos" className="mt-0 min-w-0">
        <SitioMetadatosTab sitio={sitio} />
      </TabsContent>

      <TabsContent value="catalogos" className="mt-0 min-w-0">
        <SitioCatalogosTab key={sitio.id} siteId={sitio.id} />
      </TabsContent>

      <TabsContent value="estructura" className="mt-0 min-w-0">
        {configQuery.isLoading ? (
          <Skeleton className="h-72 w-full rounded-xl" />
        ) : configQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(configQuery.error)} />
        ) : configQuery.data ? (
          <SitioEstructuraCodigoTab
            siteId={sitio.id}
            siteTitle={sitio.title}
            detalle={configQuery.data}
          />
        ) : null}
      </TabsContent>

      <TabsContent value="parametros" className="mt-0 min-w-0">
        {configQuery.isLoading ? (
          <Skeleton className="h-72 w-full rounded-xl" />
        ) : configQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(configQuery.error)} />
        ) : configQuery.data ? (
          <SitioParametrosTab siteId={sitio.id} detalle={configQuery.data} />
        ) : null}
      </TabsContent>

      <TabsContent value="notificaciones" className="mt-0 min-w-0">
        {configQuery.isLoading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : configQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(configQuery.error)} />
        ) : configQuery.data ? (
          <SitioNotificacionesTab
            siteId={sitio.id}
            detalle={configQuery.data}
          />
        ) : null}
      </TabsContent>
    </Tabs>
  );
}
