export type DisposicionFinal = "CONSERVAR" | "ARCHIVAR" | "ELIMINAR";

export type MetadatoTipoDato =
  | "TEXTO"
  | "TEXTAREA"
  | "NUMERO"
  | "MONEDA"
  | "FECHA"
  | "BOOLEANO"
  | "SELECCION";

export interface CatMetadatoCampo {
  id: string;
  tipoDocumentalId: string | null;
  tipoDocumental?: CatTipoDocumental | null;
  clave: string;
  etiqueta: string;
  descripcion: string | null;
  tipoDato: MetadatoTipoDato;
  opciones: string[];
  obligatorio: boolean;
  filtrable: boolean;
  visibleEnTabla: boolean;
  orden: number;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export const METADATO_TIPO_DATO_LABELS: Record<MetadatoTipoDato, string> = {
  TEXTO: "Texto corto",
  TEXTAREA: "Texto largo",
  NUMERO: "Número",
  MONEDA: "Moneda / Monto",
  FECHA: "Fecha",
  BOOLEANO: "Sí / No",
  SELECCION: "Lista desplegable",
};

export const METADATO_TIPOS_DATO: MetadatoTipoDato[] = [
  "TEXTO",
  "TEXTAREA",
  "NUMERO",
  "MONEDA",
  "FECHA",
  "BOOLEANO",
  "SELECCION",
];

export type CorrelativoEntidad = "DOCUMENTO" | "EXPEDIENTE";
export type CorrelativoReinicio = "ANUAL" | "CONTINUO";

export interface CatCorrelativoSerie {
  id: string;
  nombre: string;
  entidad: CorrelativoEntidad;
  tipoDocumentalId: string | null;
  tipoDocumental?: CatTipoDocumental | null;
  areaId: string | null;
  area?: CatArea | null;
  prefijo: string;
  formato: string;
  reinicio: CorrelativoReinicio;
  numeroInicial: number;
  autoAsignar: boolean;
  permitirManual: boolean;
  activo: boolean;
  periodoActual: number;
  ultimoNumero: number;
  proximoNumero: number;
  proximoCodigo: string;
  createdAt: string;
  updatedAt: string;
}

export interface CorrelativoPreviewResponse {
  hasSerie: boolean;
  serieId: string | null;
  serieNombre: string | null;
  formato: string | null;
  proximoCodigo: string | null;
  autoAsignar: boolean;
  permitirManual: boolean;
}

export const CORRELATIVO_ENTIDAD_LABELS: Record<CorrelativoEntidad, string> = {
  DOCUMENTO: "Documento",
  EXPEDIENTE: "Expediente",
};

export const CORRELATIVO_REINICIO_LABELS: Record<CorrelativoReinicio, string> = {
  ANUAL: "Anual (por gestión)",
  CONTINUO: "Continuo (sin reinicio)",
};

export interface CatArea {
  id: string;
  codigo: string;
  nombre: string;
  sigla: string | null;
  descripcion: string | null;
  activo: boolean;
  orden: number;
  createdAt: string;
  updatedAt: string;
}

export interface CatTipoDocumental {
  id: string;
  codigo: string;
  nombre: string;
  prefijoCodigo: string | null;
  descripcion: string | null;
  plazoRetencionAnios: number | null;
  disposicionFinal: DisposicionFinal | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlantillaCarpetaPermission {
  authorityId: string;
  name: string;
  accessStatus: "ALLOWED" | "DENIED";
}

export interface PlantillaCarpetaNodo {
  name: string;
  title?: string;
  description?: string;
  breakInheritance?: boolean;
  permissions?: PlantillaCarpetaPermission[];
  children?: PlantillaCarpetaNodo[];
}

export interface CatPlantillaCarpeta {
  id: string;
  nombre: string;
  descripcion: string | null;
  estructura: PlantillaCarpetaNodo[];
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RetencionAlertaItem {
  documentoId: string;
  codigo: string | null;
  titulo: string;
  area: string | null;
  tipoDocumental: string;
  createdAt: string;
  fechaVencimiento: string;
  diasRestantes: number;
  estadoAlerta: "VENCIDO" | "PROXIMO";
  plazoRetencionAnios: number;
  disposicionFinal: DisposicionFinal | null;
}

export interface RetencionAlertasResponse {
  totalVencidos: number;
  totalProximos: number;
  items: RetencionAlertaItem[];
}

export interface ApplyPlantillaResult {
  plantillaId: string;
  plantillaNombre: string;
  targetFolderId: string;
  createdCount: number;
  skippedExistingCount: number;
  aclAppliedCount: number;
  folders: Array<{
    name: string;
    nodeId: string;
    status: "created" | "existing";
  }>;
}

export const DISPOSICION_FINAL_LABELS: Record<DisposicionFinal, string> = {
  CONSERVAR: "Conservar permanentemente",
  ARCHIVAR: "Transferir a archivo histórico",
  ELIMINAR: "Eliminar al vencimiento",
};
