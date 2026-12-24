export interface AuditableRecord {
  id: string;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CatFormatoArchivo extends AuditableRecord {
  categoria: string;
  extension: string;
  mimeType: string | null;
  visualizableWeb: boolean;
  descripcion: string | null;
  activo: boolean;
}

export interface CreateFormatoArchivoPayload {
  categoria: string;
  extension: string;
  mimeType?: string;
  visualizableWeb?: boolean;
  descripcion?: string;
  activo?: boolean;
}
