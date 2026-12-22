export interface SistemaServiceHealth {
  name: string;
  status: "up" | "down" | "degraded";
  latencyMs: number;
  message: string;
}

export interface AlfrescoDiscoveryInfo {
  id: string;
  edition: string;
  version: {
    major: string;
    minor: string;
    patch: string;
    hotfix?: string;
    display: string;
  };
  status?: {
    isReadOnly?: boolean;
    isAuditEnabled?: boolean;
    isQuickShareEnabled?: boolean;
    isThumbnailGenerationEnabled?: boolean;
  };
  modules: Array<{
    id: string;
    title?: string;
    version?: string;
    installState?: string;
  }>;
}

export interface RepositorioSistemaEstadoResponse {
  checkedAt: string;
  services: {
    postgres: SistemaServiceHealth;
    keycloak: SistemaServiceHealth;
    alfresco: SistemaServiceHealth;
    opensearch: SistemaServiceHealth;
  };
  metrics: {
    databaseSizeBytes: number;
    totalSitios: number;
    totalExpedientes: number;
    totalDocumentos: number;
    totalBytesDocumentos: number;
    papeleraCount: number;
    papeleraBytes: number;
    retencionVencidos: number;
    retencionProximos: number;
  };
  storageByTipo: Array<{
    tipoDocumental: string;
    documentos: number;
    bytes: number;
  }>;
  discovery?: AlfrescoDiscoveryInfo | null;
}
