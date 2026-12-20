import {
  Building2,
  FileType,
  FolderKanban,
  Hash,
  Loader2,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { useMiAccesoQuery } from "@/modules/seguridad";
import { AreasTab } from "../components/AreasTab";
import { CorrelativosTab } from "../components/CorrelativosTab";
import { MetadatosTab } from "../components/MetadatosTab";
import { PlantillasTab } from "../components/PlantillasTab";
import { TiposDocumentalesTab } from "../components/TiposDocumentalesTab";

export function CatalogosPage() {
  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  return (
    <PageContainer>
      <PageHeader
        title="Catálogos y Retención"
        description="Administración de áreas/gerencias, tipos documentales con políticas de retención, metadatos dinámicos y plantillas de carpetas."
      />

      {miAccesoQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Verificando permisos de administración...
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="space-y-1">
              <p className="text-sm font-medium">Acceso restringido</p>
              <p className="text-sm text-muted-foreground">
                Solo cuentas administradoras pueden modificar los catálogos
                institucionales y políticas de retención.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="areas" className="space-y-4">
          <TabsList>
            <TabsTrigger value="areas">
              <Building2 className="size-4" />
              Áreas / Gerencias
            </TabsTrigger>
            <TabsTrigger value="tipos">
              <FileType className="size-4" />
              Tipos y Retención
            </TabsTrigger>
            <TabsTrigger value="metadatos">
              <SlidersHorizontal className="size-4" />
              Metadatos
            </TabsTrigger>
            <TabsTrigger value="correlativos">
              <Hash className="size-4" />
              Correlativos
            </TabsTrigger>
            <TabsTrigger value="plantillas">
              <FolderKanban className="size-4" />
              Plantillas de Carpetas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="areas">
            <AreasTab />
          </TabsContent>

          <TabsContent value="tipos">
            <TiposDocumentalesTab />
          </TabsContent>

          <TabsContent value="metadatos">
            <MetadatosTab />
          </TabsContent>

          <TabsContent value="correlativos">
            <CorrelativosTab />
          </TabsContent>

          <TabsContent value="plantillas">
            <PlantillasTab />
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}
