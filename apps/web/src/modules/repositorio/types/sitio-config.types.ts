export interface SitioConfigItem {
  id: string;
  siteId: string;
  documentLibraryNodeId: string | null;
  esquemaCodificacionId: string | null;
  correlativoPorSitio: boolean;
  prefijoSitio: string | null;
  prefijoRevisionOverride: string | null;
  digitosCorrelativoOverride: number | null;
  parametrosOverride: Record<string, string>;
  notificacionesActivas: boolean;
  correoRemitente: string | null;
  correosNotificacion: string[];
  alertasRetencionActivas: boolean;
  diasAvisoRetencion: number;
  notificarSubida: boolean;
  notificarRevision: boolean;
  notificarAprobacion: boolean;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SitioParametroResuelto {
  clave: string;
  categoria: string;
  descripcion: string | null;
  valorGlobal: string;
  valorSitio: string | null;
  valorEfectivo: string;
  esOverride: boolean;
}

export interface SitioConfigDetalle {
  siteId: string;
  documentLibraryNodeId: string | null;
  hasCustomConfig: boolean;
  config: SitioConfigItem | null;
  esquemaEfectivoId: string | null;
  esquemaEfectivoNombre: string | null;
  parametrosResueltos: SitioParametroResuelto[];
}

export interface SitioCorrelativoItem {
  id: string;
  esquemaId: string;
  esquemaCodigo: string;
  esquemaNombre: string;
  claveCompuesta: string;
  ultimoNumero: number;
  updatedAt: string;
}

export interface UpsertSitioConfigPayload {
  esquemaCodificacionId?: string | null;
  correlativoPorSitio?: boolean;
  prefijoSitio?: string | null;
  prefijoRevisionOverride?: string | null;
  digitosCorrelativoOverride?: number | null;
  parametrosOverride?: Record<string, string>;
  notificacionesActivas?: boolean;
  correoRemitente?: string | null;
  correosNotificacion?: string[];
  alertasRetencionActivas?: boolean;
  diasAvisoRetencion?: number;
  notificarSubida?: boolean;
  notificarRevision?: boolean;
  notificarAprobacion?: boolean;
}
