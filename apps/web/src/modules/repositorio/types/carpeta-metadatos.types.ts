export interface CarpetaAlfrescoMetadatos {
  nodeId: string;
  name: string;
  nodeType: string;
  path: string | null;
  title: string | null;
  description: string | null;
  aspectNames: string[];
  properties: Record<string, unknown>;
  aspectoExpediente: string;
  modifiedAt: string | null;
}

export interface CarpetaMetadatosConfigItem {
  id: string;
  alfrescoNodeId: string;
  alfrescoPath: string | null;
  nombreCarpeta: string | null;
  heredarASubcarpetas: boolean;
  defaultTipoDocumental: string | null;
  defaultEspecialidadCodigo: string | null;
  defaultEtapaCodigo: string | null;
  defaultConfidencialidad: string | null;
  defaultEstado: string | null;
  defaultResponsable: string | null;
  defaultPalabrasClave: string[];
  camposObligatorios: string[];
  camposVisibles: string[];
  valoresPorDefecto: Record<string, unknown>;
  esquemaCodificacionId: string | null;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
  inheritedFromNodeId: string | null;
  inheritedFromName: string | null;
}

export interface CarpetaMetadatosDetalle {
  alfresco: CarpetaAlfrescoMetadatos;
  config: CarpetaMetadatosConfigItem | null;
  effectiveConfig: CarpetaMetadatosConfigItem | null;
}

export interface UpdateCarpetaAlfrescoMetadatosPayload {
  title?: string;
  description?: string;
  aspectNames?: string[];
  properties?: Record<string, unknown>;
}

export interface UpsertCarpetaMetadatosConfigPayload {
  heredarASubcarpetas?: boolean;
  defaultTipoDocumental?: string | null;
  defaultEspecialidadCodigo?: string | null;
  defaultEtapaCodigo?: string | null;
  defaultConfidencialidad?: string | null;
  defaultEstado?: string | null;
  defaultResponsable?: string | null;
  defaultPalabrasClave?: string[];
  camposObligatorios?: string[];
  camposVisibles?: string[];
  valoresPorDefecto?: Record<string, unknown>;
  esquemaCodificacionId?: string | null;
}
