import { api } from "@/lib/api";

export type CampoAmbito = "DOCUMENTO" | "CARPETA";

export interface CatCampoDocumentoItem {
  id: string;
  siteId?: string | null;
  clave: string;
  etiqueta: string;
  alfrescoPropiedad: string;
  ambito: CampoAmbito;
  tipoControl: string;
  catalogoFuente: string | null;
  placeholder: string | null;
  descripcion: string | null;
  grupo: string;
  visiblePorDefecto: boolean;
  obligatorioPorDefecto: boolean;
  orden: number;
  esSistema: boolean;
  activo: boolean;
}

export interface CmmSyncResult {
  synced: boolean;
  message: string;
}

export interface CampoDocumentoWithSync extends CatCampoDocumentoItem {
  alfrescoSync?: CmmSyncResult;
}

export interface CreateCampoDocumentoPayload {
  siteId?: string | null;
  clave: string;
  etiqueta: string;
  alfrescoPropiedad: string;
  ambito?: CampoAmbito;
  tipoControl?: string;
  catalogoFuente?: string | null;
  placeholder?: string | null;
  descripcion?: string | null;
  grupo?: string;
  visiblePorDefecto?: boolean;
  obligatorioPorDefecto?: boolean;
  orden?: number;
}

export interface UpdateCampoDocumentoPayload {
  grupo?: string;
  etiqueta?: string;
  alfrescoPropiedad?: string;
  ambito?: CampoAmbito;
  tipoControl?: string;
  catalogoFuente?: string | null;
  placeholder?: string | null;
  visiblePorDefecto?: boolean;
  obligatorioPorDefecto?: boolean;
  orden?: number;
  activo?: boolean;
}

export async function listCamposDocumento(
  soloActivos = true,
  ambito?: CampoAmbito,
  siteId?: string,
): Promise<CatCampoDocumentoItem[]> {
  const params: Record<string, unknown> = {};
  if (soloActivos) params.soloActivos = true;
  if (ambito) params.ambito = ambito;
  if (siteId) params.siteId = siteId;

  const { data } = await api.get<CatCampoDocumentoItem[]>(
    "/catalogos/campos-documento",
    { params: Object.keys(params).length > 0 ? params : undefined },
  );
  return data;
}

export async function createCampoDocumento(
  payload: CreateCampoDocumentoPayload,
): Promise<CampoDocumentoWithSync> {
  const { data } = await api.post<CampoDocumentoWithSync>(
    "/catalogos/campos-documento",
    payload,
  );
  return data;
}

export interface CamposLoteResult {
  creados: Array<
    CampoDocumentoWithSync & { indice: number; opcionesConError: string[] }
  >;
  errores: Array<{ indice: number; etiqueta: string; mensaje: string }>;
}

export async function createCamposDocumentoLote(
  campos: Array<
    CreateCampoDocumentoPayload & {
      opciones?: Array<{ codigo: string; valor: string }>;
    }
  >,
): Promise<CamposLoteResult> {
  const { data } = await api.post<CamposLoteResult>(
    "/catalogos/campos-documento/lote",
    { campos },
    // Cada campo se sincroniza con Alfresco: tarda más que una petición normal.
    { timeout: 300_000 },
  );
  return data;
}

export async function updateCampoDocumento(
  id: string,
  payload: UpdateCampoDocumentoPayload,
): Promise<CatCampoDocumentoItem> {
  const { data } = await api.patch<CatCampoDocumentoItem>(
    `/catalogos/campos-documento/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
}

export async function deleteCampoDocumento(id: string): Promise<void> {
  await api.delete(`/catalogos/campos-documento/${encodeURIComponent(id)}`);
}
