export type ExpedienteEstado =
  | "BORRADOR"
  | "EN_TRAMITE"
  | "ARCHIVADO"
  | "CERRADO";

export interface Expediente {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  tipoProyecto: string | null;
  responsableUnidad: string | null;
  plantillaCarpetaId: string | null;
  estado: ExpedienteEstado;
  alfrescoFolderId: string | null;
  alfrescoPath: string | null;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListExpedientesParams {
  page?: number;
  limit?: number;
  search?: string;
  estado?: ExpedienteEstado;
}

export interface CreateExpedientePayload {
  codigo?: string;
  titulo: string;
  descripcion?: string;
  tipoProyecto?: string;
  responsableUnidad?: string;
  plantillaCarpetaId?: string;
  estado?: ExpedienteEstado;
}

export interface UpdateExpedientePayload {
  titulo?: string;
  motivoCambioNombre?: string;
  descripcion?: string;
  tipoProyecto?: string;
  responsableUnidad?: string;
  estado?: ExpedienteEstado;
}
