import type { CarpetaMetadatosConfigItem } from "@/modules/repositorio/types/carpeta-metadatos.types";

export interface CarpetaDocumentosConfigCardProps {
  siteId: string;
  nodeId: string;
  folderName: string;
  config: CarpetaMetadatosConfigItem | null;
  effectiveConfig: CarpetaMetadatosConfigItem | null;
}
