export interface DocumentoRelacionItem {
  id: string;
  /** SALIENTE: este documento es el origen. */
  sentido: 'SALIENTE' | 'ENTRANTE';
  etiqueta: string;
  observacion: string | null;
  syncPendiente: boolean;
  creadoPor: string;
  createdAt: Date;
  documento: {
    id: string;
    titulo: string;
    codigo: string | null;
    revision: string;
    estado: string;
    alfrescoNodeId: string;
    nombreArchivo: string;
    mimeType: string;
  };
}
