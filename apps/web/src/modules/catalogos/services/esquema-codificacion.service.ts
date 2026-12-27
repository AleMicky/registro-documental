import { api } from "@/lib/api";

export type SegmentoCodificacionTipo =
  | "PREFIJO_FIJO"
  | "METADATO"
  | "GESTION"
  | "CORRELATIVO"
  | "REVISION";

export type FormatoFecha = "AAAA" | "AA" | "AAMM" | "AAAAMMDD";

export interface SegmentoCodificacionItem {
  orden: number;
  tipo: SegmentoCodificacionTipo;
  etiqueta: string;
  valorFijo?: string | null;
  campoClave?: string | null;
  usarNombre?: boolean;
  formatoFecha?: FormatoFecha | null;
  usaEnCorrelativo: boolean;
  obligatorio: boolean;
}

export interface CatEsquemaCodificacionItem {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  separador: string;
  digitosCorrelativo: number;
  prefijoRevision: string;
  digitosRevision: number;
  correlativoPorCarpeta: boolean;
  siteId: string | null;
  segmentos: SegmentoCodificacionItem[];
  esPredeterminado: boolean;
  activo: boolean;
}

export interface CreateEsquemaCodificacionPayload {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  separador?: string;
  digitosCorrelativo?: number;
  prefijoRevision?: string;
  digitosRevision?: number;
  correlativoPorCarpeta?: boolean;
  siteId?: string | null;
  segmentos: SegmentoCodificacionItem[];
}

export interface UpdateEsquemaCodificacionPayload {
  codigo?: string;
  nombre?: string;
  descripcion?: string | null;
  separador?: string;
  digitosCorrelativo?: number;
  prefijoRevision?: string;
  digitosRevision?: number;
  correlativoPorCarpeta?: boolean;
  segmentos?: SegmentoCodificacionItem[];
}

export async function getEsquemaCodificacionActivo(): Promise<CatEsquemaCodificacionItem | null> {
  const { data } = await api.get<CatEsquemaCodificacionItem | null>(
    "/catalogos/esquema-codificacion/activo",
  );
  return data ?? null;
}

export async function listEsquemasCodificacion(
  siteId?: string,
): Promise<CatEsquemaCodificacionItem[]> {
  const { data } = await api.get<CatEsquemaCodificacionItem[]>(
    "/catalogos/esquema-codificacion",
    { params: siteId ? { siteId } : undefined },
  );
  return data;
}

export async function createEsquemaCodificacion(
  payload: CreateEsquemaCodificacionPayload,
): Promise<CatEsquemaCodificacionItem> {
  const { data } = await api.post<CatEsquemaCodificacionItem>(
    "/catalogos/esquema-codificacion",
    payload,
  );
  return data;
}

export async function updateEsquemaCodificacion(
  id: string,
  payload: UpdateEsquemaCodificacionPayload,
): Promise<CatEsquemaCodificacionItem> {
  const { data } = await api.put<CatEsquemaCodificacionItem>(
    `/catalogos/esquema-codificacion/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
}

export async function setEsquemaCodificacionPredeterminado(
  id: string,
): Promise<CatEsquemaCodificacionItem> {
  const { data } = await api.patch<CatEsquemaCodificacionItem>(
    `/catalogos/esquema-codificacion/${encodeURIComponent(id)}/predeterminado`,
  );
  return data;
}

export async function deleteEsquemaCodificacion(id: string): Promise<void> {
  await api.delete(
    `/catalogos/esquema-codificacion/${encodeURIComponent(id)}`,
  );
}
