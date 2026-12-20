import {
  Activity,
  Building2,
  FolderLock,
  Loader2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { ErrorAlert, PageHeader } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { AlfrescoStatusBadge } from "@/modules/alfresco";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { CarpetasPermisosTab } from "../components/CarpetasPermisosTab";
import { PapeleraTab } from "../components/PapeleraTab";
import { SistemaTab } from "../components/SistemaTab";
import { SitiosTab } from "../components/SitiosTab";
import { useAutoridadesQuery } from "../hooks/useRepositorio";
import type { RepositorioSitio } from "../types/repositorio.types";

export function RepositorioPage() {
  const [activeTab, setActiveTab] = useState("sitios");
  const [selectedFolderFromSite, setSelectedFolderFromSite] = useState<{
    nodeId: string;
    name: string;
    label: string;
    canRenameOrDelete: boolean;
  } | null>(null);

  const miAccesoQuery = useMiAccesoQuery();
  const canManageRepository = miAccesoQuery.data?.canManageSecurity ?? false;
  const autoridadesQuery = useAutoridadesQuery(canManageRepository);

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

  return (
    <section className="space-y-6">
      <PageHeader
        title="Repositorio Alfresco"
        description="Administración de sitios, miembros, estructura de carpetas, permisos ACL y papelera del repositorio."
        badge={<AlfrescoStatusBadge />}
      />

      {miAccesoQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Verificando permisos de administración...
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageRepository ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                Acceso restringido a administradores
              </p>
              <p className="text-sm text-muted-foreground">
                Tu cuenta no tiene permisos administrativos para gestionar
                sitios, ACLs o la papelera del repositorio Alfresco. Se requiere
                uno de los roles:{" "}
                <code>
                  {miAccesoQuery.data?.requiredAdminRoles.join(", ") ||
                    "registro_admin"}
                </code>
                .
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="sitios">
              <Building2 className="size-4" />
              Sitios y Miembros
            </TabsTrigger>
            <TabsTrigger value="permisos">
              <FolderLock className="size-4" />
              Carpetas y Permisos (ACL)
            </TabsTrigger>
            <TabsTrigger value="papelera">
              <Trash2 className="size-4" />
              Papelera
            </TabsTrigger>
            <TabsTrigger value="sistema">
              <Activity className="size-4" />
              Estado del Sistema
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sitios">
            <SitiosTab
              autoridades={autoridadesQuery.data}
              onInspectPermissions={handleInspectSitePermissions}
            />
          </TabsContent>

          <TabsContent value="permisos">
            <CarpetasPermisosTab
              autoridades={autoridadesQuery.data}
              initialFolder={selectedFolderFromSite}
            />
          </TabsContent>

          <TabsContent value="papelera">
            <PapeleraTab />
          </TabsContent>

          <TabsContent value="sistema">
            <SistemaTab />
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
}
