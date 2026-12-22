export interface CatFlujoTransicion {
  id: string;
  estadoOrigen: string;
  estadoDestino: string;
  accion: string;
  etiqueta: string;
  requiereComentario: boolean;
  requiereEvidencia: boolean;
  marcaAprobado: boolean;
  marcaVigente: boolean;
  permisoRequerido: string | null;
  orden: number;
}

export interface DocumentoFlujoEvento {
  id: string;
  documentoId: string;
  revision: string;
  estadoAnterior: string;
  estadoNuevo: string;
  accion: string;
  comentario: string | null;
  evidencia: string | null;
  creadoPor: string;
  createdAt: string;
}

export interface DocumentoRevision {
  id: string;
  documentoId: string;
  revision: string;
  alfrescoVersionId: string | null;
  nombreArchivo: string;
  estado: string;
  motivoCambio: string | null;
  responsable: string | null;
  evidenciaAprobacion: string | null;
  esVigente: boolean;
  creadoPor: string;
  createdAt: string;
}

export interface EjecutarTransicionPayload {
  estadoDestino: string;
  comentario?: string;
  evidencia?: string;
}
