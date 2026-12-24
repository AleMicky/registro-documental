import { ErrorAlert } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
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
    <div className="space-y-3">
      <CarpetaAlfrescoMetadatosCard
        key={`alfresco-${alfresco.nodeId}-${alfresco.modifiedAt ?? ""}`}
        alfresco={alfresco}
      />
      <CarpetaDocumentosConfigCard
        key={`config-${nodeId}-${config?.updatedAt ?? effectiveConfig?.updatedAt ?? "none"}`}
        siteId={siteId}
        nodeId={nodeId}
        folderName={folderName}
        config={config}
        effectiveConfig={effectiveConfig}
      />
    </div>
  );
}
