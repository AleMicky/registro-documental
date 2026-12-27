export interface SitioConfigItem {
  id: string;
  siteId: string;
  documentLibraryNodeId: string | null;
  esquemaCodificacionId: string | null;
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

export interface SitioConfigDetalle {
  siteId: string;
  documentLibraryNodeId: string | null;
  hasCustomConfig: boolean;
  config: SitioConfigItem | null;
  esquemaEfectivoId: string | null;
  esquemaEfectivoNombre: string | null;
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
  notificacionesActivas?: boolean;
  correoRemitente?: string | null;
  correosNotificacion?: string[];
  alertasRetencionActivas?: boolean;
  diasAvisoRetencion?: number;
  notificarSubida?: boolean;
  notificarRevision?: boolean;
  notificarAprobacion?: boolean;
}
