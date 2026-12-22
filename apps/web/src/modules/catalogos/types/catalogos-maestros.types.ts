export interface AuditableRecord {
  id: string;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CatEspecialidad extends AuditableRecord {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  orden: number;
  activo: boolean;
}

export interface CatEtapa extends AuditableRecord {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  orden: number;
  activo: boolean;
}

export type PalabraClaveEstado = "ACTIVO" | "PENDIENTE" | "INACTIVO";

export interface CatPalabraClave extends AuditableRecord {
  codigo: string;
  nombreNormalizado: string;
  categoria: string;
  sinonimos: string[];
  estado: PalabraClaveEstado;
  observaciones: string | null;
  activo: boolean;
}

export interface CatFormatoArchivo extends AuditableRecord {
  categoria: string;
  extension: string;
  mimeType: string | null;
  visualizableWeb: boolean;
  descripcion: string | null;
  activo: boolean;
}

export interface CreateEspecialidadPayload {
  siteId?: string | null;
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden?: number;
  activo?: boolean;
}

export interface CreateEtapaPayload {
  siteId?: string | null;
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden?: number;
  activo?: boolean;
}

export interface CreatePalabraClavePayload {
  siteId?: string | null;
  codigo: string;
  nombreNormalizado: string;
  categoria: string;
  sinonimos?: string[];
  estado?: PalabraClaveEstado;
  observaciones?: string;
  activo?: boolean;
}

export interface CreateFormatoArchivoPayload {
  categoria: string;
  extension: string;
  mimeType?: string;
  visualizableWeb?: boolean;
  descripcion?: string;
  activo?: boolean;
}
