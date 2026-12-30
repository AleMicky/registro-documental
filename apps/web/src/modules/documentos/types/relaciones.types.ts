export interface TipoRelacionDocumento {
  id: string;
  codigo: string;
  nombre: string;
  nombreInverso: string;
}

export interface DocumentoRelacion {
  id: string;
  sentido: "SALIENTE" | "ENTRANTE";
  etiqueta: string;
  observacion: string | null;
  syncPendiente: boolean;
  creadoPor: string;
  createdAt: string;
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

export interface CrearRelacionPayload {
  destinoId: string;
  tipoId: string;
  observacion?: string;
}
