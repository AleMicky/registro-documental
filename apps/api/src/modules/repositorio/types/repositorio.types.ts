import type {
  AlfrescoDiscoveryInfo,
  AlfrescoGroup,
  AlfrescoPerson,
  AlfrescoSite,
  AlfrescoSiteGroupMember,
  AlfrescoSitePersonMember,
} from '../../../integrations/alfresco';

export interface RepositorioSitioDetalle {
  site: AlfrescoSite;
  groupMembers: AlfrescoSiteGroupMember[];
  personMembers: AlfrescoSitePersonMember[];
}

export interface RepositorioAutoridadesResponse {
  groups: AlfrescoGroup[];
  users: AlfrescoPerson[];
}

export interface SistemaServiceHealth {
  name: string;
  status: 'up' | 'down' | 'degraded';
  latencyMs: number;
  message: string;
}

export interface SistemaStorageByTipo {
  tipoDocumental: string;
  documentos: number;
  bytes: number;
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
  storageByTipo: SistemaStorageByTipo[];
  discovery?: AlfrescoDiscoveryInfo | null;
}
