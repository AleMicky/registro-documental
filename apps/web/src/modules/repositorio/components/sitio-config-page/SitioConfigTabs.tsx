import type { SitioTabValue } from "@/modules/repositorio/components/sitio-config-page/SitioConfigPage.shared";
import { SitioConfigTabsNav } from "@/modules/repositorio/components/sitio-config-page/SitioConfigTabsNav";
import type { RepositorioSitio } from "@/modules/repositorio/types/sitios.types";
import type { UseQueryResult } from "@tanstack/react-query";
import type { RepositorioAutoridadesResponse } from "@/modules/repositorio/types/autoridades.types";
import type { SitioConfigDetalle } from "@/modules/repositorio/types/sitio-config.types";
import { ErrorAlert } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { SitioCarpetasTab } from "@/modules/repositorio/components/SitioCarpetasTab";
import { SitioEstructuraCodigoTab } from "@/modules/repositorio/components/SitioEstructuraCodigoTab";
import { SitioMetadatosTab } from "@/modules/repositorio/components/SitioMetadatosTab";
import { SitioAccesosTab } from "@/modules/repositorio/components/sitio-accesos/SitioAccesosTab";
import type { SelectedSiteFolder } from "@/modules/repositorio/components/SitioFolderTree";
import { SitioNotificacionesTab } from "@/modules/repositorio/components/SitioNotificacionesTab";
import { SitioParametrosTab } from "@/modules/repositorio/components/SitioParametrosTab";

interface SitioConfigTabsProps {
  activeTab: SitioTabValue;
  handleTabChange: (value: string) => void;
  totalMiembros: number;
  sitio: RepositorioSitio;
  autoridadesQuery: UseQueryResult<RepositorioAutoridadesResponse, Error>;
  configQuery: UseQueryResult<SitioConfigDetalle, Error>;
  accessFolder: SelectedSiteFolder | null;
  onAccessFolderChange: (folder: SelectedSiteFolder | null) => void;
}

export function SitioConfigTabs({
  activeTab,
  handleTabChange,
  totalMiembros,
  sitio,
  autoridadesQuery,
  configQuery,
  accessFolder,
  onAccessFolderChange,
}: SitioConfigTabsProps) {
  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="min-w-0 space-y-3"
    >
      <SitioConfigTabsNav activeTab={activeTab} totalMiembros={totalMiembros} />

      <TabsContent value="carpetas" className="mt-0 min-w-0">
        <SitioCarpetasTab
          key={sitio.id}
          sitio={sitio}
          onManageAccess={(folder) => {
            onAccessFolderChange(folder);
            handleTabChange("accesos");
          }}
        />
      </TabsContent>

      <TabsContent value="accesos" className="mt-0 min-w-0">
        <SitioAccesosTab
          key={sitio.id}
          sitio={sitio}
          autoridades={autoridadesQuery.data}
          folder={accessFolder}
          onFolderChange={onAccessFolderChange}
        />
      </TabsContent>

      <TabsContent value="metadatos" className="mt-0 min-w-0">
        <SitioMetadatosTab key={sitio.id} sitio={sitio} />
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
