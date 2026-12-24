import { type CatCampoDocumentoItem } from "@/modules/catalogos";
import type { CarpetaMetadatosConfigItem } from "@/modules/repositorio/types/carpeta-metadatos.types";

export function buildInitialDefaultsMap(
  source: CarpetaMetadatosConfigItem | null,
): Record<string, string> {
  const map: Record<string, string> = {};
  if (!source) return map;

  for (const [k, v] of Object.entries(source.valoresPorDefecto ?? {})) {
    if (Array.isArray(v)) map[k] = v.join(", ");
    else if (typeof v === "string") map[k] = v;
  }

  if (source.defaultTipoDocumental && !map.tipoDocumental) {
    map.tipoDocumental = source.defaultTipoDocumental;
  }
  if (source.defaultEspecialidadCodigo && !map.especialidadCodigo) {
    map.especialidadCodigo = source.defaultEspecialidadCodigo;
  }
  if (source.defaultEtapaCodigo && !map.etapaCodigo) {
    map.etapaCodigo = source.defaultEtapaCodigo;
  }
  if (source.defaultConfidencialidad && !map.confidencialidad) {
    map.confidencialidad = source.defaultConfidencialidad;
  }
  if (source.defaultEstado && !map.estado) {
    map.estado = source.defaultEstado;
  }
  if (source.defaultResponsable && !map.responsable) {
    map.responsable = source.defaultResponsable;
  }
  if (source.defaultPalabrasClave.length > 0 && !map.palabrasClave) {
    map.palabrasClave = source.defaultPalabrasClave.join(", ");
  }

  return map;
}

export interface CarpetaDocumentosConfigFormProps {
  siteId: string;
  nodeId: string;
  folderName: string;
  campos: CatCampoDocumentoItem[];
  onEditCampo: (campo: CatCampoDocumentoItem) => void;
  onValoresCampo: (campo: CatCampoDocumentoItem) => void;
  config: CarpetaMetadatosConfigItem | null;
  effectiveConfig: CarpetaMetadatosConfigItem | null;
}
