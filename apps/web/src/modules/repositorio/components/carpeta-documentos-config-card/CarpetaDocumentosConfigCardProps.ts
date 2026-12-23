import type { CarpetaMetadatosConfigItem } from "@/modules/repositorio/types/carpeta-metadatos.types";

export interface CarpetaDocumentosConfigCardProps {
  nodeId: string;
  folderName: string;
  config: CarpetaMetadatosConfigItem | null;
  effectiveConfig: CarpetaMetadatosConfigItem | null;
}
