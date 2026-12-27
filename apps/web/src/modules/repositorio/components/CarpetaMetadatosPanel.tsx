import { FileText, Folder } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api";
import { useCarpetaMetadatosDetalleQuery } from "../hooks/useCarpetaMetadatos";
import { CarpetaAlfrescoMetadatosCard } from "./CarpetaAlfrescoMetadatosCard";
import { CarpetaDocumentosConfigCard } from "./CarpetaDocumentosConfigCard";

interface CarpetaMetadatosPanelProps {
  siteId: string;
  nodeId: string;
  folderName: string;
}

export function CarpetaMetadatosPanel({
  siteId,
  nodeId,
  folderName,
}: CarpetaMetadatosPanelProps) {
  const detalleQuery = useCarpetaMetadatosDetalleQuery(nodeId);

  if (detalleQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (detalleQuery.isError) {
    return <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />;
  }

  if (!detalleQuery.data) return null;

  const { alfresco, config, effectiveConfig } = detalleQuery.data;

  return (
    // forceMount: cambiar de vista no descarta lo escrito en la otra.
    <Tabs defaultValue="documentos" className="min-w-0 gap-3">
      <TabsList>
        <TabsTrigger value="documentos">
          <FileText />
          Campos de los documentos
        </TabsTrigger>
        <TabsTrigger value="carpeta">
          <Folder />
          Datos de la carpeta
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value="documentos"
        forceMount
        className="space-y-2 data-[state=inactive]:hidden"
      >
        <p className="text-xs text-muted-foreground">
          Qué se pide al subir un documento a “{folderName}”. Las subcarpetas lo
          heredan, salvo que definan su propia regla.
        </p>
        <CarpetaDocumentosConfigCard
          key={`config-${nodeId}-${config?.updatedAt ?? effectiveConfig?.updatedAt ?? "none"}`}
          siteId={siteId}
          nodeId={nodeId}
          folderName={folderName}
          config={config}
          effectiveConfig={effectiveConfig}
        />
      </TabsContent>

      <TabsContent
        value="carpeta"
        forceMount
        className="space-y-2 data-[state=inactive]:hidden"
      >
        <p className="text-xs text-muted-foreground">
          Información que describe a la carpeta en sí, no a sus documentos.
        </p>
        <CarpetaAlfrescoMetadatosCard
          key={`alfresco-${alfresco.nodeId}-${alfresco.modifiedAt ?? ""}`}
          siteId={siteId}
          alfresco={alfresco}
        />
      </TabsContent>
    </Tabs>
  );
}
