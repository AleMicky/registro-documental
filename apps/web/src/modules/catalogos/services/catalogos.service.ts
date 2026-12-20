import { api } from "@/lib/api";
import type {
  ApplyPlantillaResult,
  CatArea,
  CatCorrelativoSerie,
  CatMetadatoCampo,
  CatPlantillaCarpeta,
  CatTipoDocumental,
  CorrelativoEntidad,
  CorrelativoPreviewResponse,
  CorrelativoReinicio,
  DisposicionFinal,
  MetadatoTipoDato,
  PlantillaCarpetaNodo,
  RetencionAlertasResponse,
} from "../types/catalogos.types";

export async function listAreas(soloActivos = false): Promise<CatArea[]> {
  const { data } = await api.get<CatArea[]>("/catalogos/areas", {
    params: { soloActivos },
  });
  return data;
}

export async function createArea(payload: {
  codigo: string;
  nombre: string;
  sigla?: string;
  descripcion?: string;
  orden?: number;
  activo?: boolean;
}): Promise<CatArea> {
  const { data } = await api.post<CatArea>("/catalogos/areas", payload);
  return data;
}

export async function updateArea(
  id: string,
  payload: {
    nombre?: string;
    sigla?: string;
    descripcion?: string;
    orden?: number;
    activo?: boolean;
  },
): Promise<CatArea> {
  const { data } = await api.patch<CatArea>(`/catalogos/areas/${id}`, payload);
  return data;
}

export async function deleteArea(id: string): Promise<void> {
  await api.delete(`/catalogos/areas/${id}`);
}

export async function listTiposDocumentales(
  soloActivos = false,
): Promise<CatTipoDocumental[]> {
  const { data } = await api.get<CatTipoDocumental[]>(
    "/catalogos/tipos-documentales",
    { params: { soloActivos } },
  );
  return data;
}

export async function sugerirCodigoDocumental(
  tipoCodigo: string,
): Promise<{ codigoSugerido: string; prefijo: string; anio: number }> {
  const { data } = await api.get<{
    codigoSugerido: string;
    prefijo: string;
    anio: number;
  }>(
    `/catalogos/tipos-documentales/${encodeURIComponent(tipoCodigo)}/sugerir-codigo`,
  );
  return data;
}

export async function createTipoDocumental(payload: {
  codigo: string;
  nombre: string;
  prefijoCodigo?: string;
  descripcion?: string;
  plazoRetencionAnios?: number | null;
  disposicionFinal?: DisposicionFinal | null;
  activo?: boolean;
}): Promise<CatTipoDocumental> {
  const { data } = await api.post<CatTipoDocumental>(
    "/catalogos/tipos-documentales",
    payload,
  );
  return data;
}

export async function updateTipoDocumental(
  id: string,
  payload: {
    nombre?: string;
    prefijoCodigo?: string;
    descripcion?: string;
    plazoRetencionAnios?: number | null;
    disposicionFinal?: DisposicionFinal | null;
    activo?: boolean;
  },
): Promise<CatTipoDocumental> {
  const { data } = await api.patch<CatTipoDocumental>(
    `/catalogos/tipos-documentales/${id}`,
    payload,
  );
  return data;
}

export async function deleteTipoDocumental(id: string): Promise<void> {
  await api.delete(`/catalogos/tipos-documentales/${id}`);
}

export async function getRetencionAlertas(): Promise<RetencionAlertasResponse> {
  const { data } = await api.get<RetencionAlertasResponse>(
    "/catalogos/retencion/alertas",
  );
  return data;
}

export async function listPlantillas(
  soloActivos = false,
): Promise<CatPlantillaCarpeta[]> {
  const { data } = await api.get<CatPlantillaCarpeta[]>(
    "/catalogos/plantillas",
    { params: { soloActivos } },
  );
  return data;
}

export async function createPlantilla(payload: {
  nombre: string;
  descripcion?: string;
  estructura: PlantillaCarpetaNodo[];
  activo?: boolean;
}): Promise<CatPlantillaCarpeta> {
  const { data } = await api.post<CatPlantillaCarpeta>(
    "/catalogos/plantillas",
    payload,
  );
  return data;
}

export async function updatePlantilla(
  id: string,
  payload: {
    nombre?: string;
    descripcion?: string;
    estructura?: PlantillaCarpetaNodo[];
    activo?: boolean;
  },
): Promise<CatPlantillaCarpeta> {
  const { data } = await api.patch<CatPlantillaCarpeta>(
    `/catalogos/plantillas/${id}`,
    payload,
  );
  return data;
}

export async function deletePlantilla(id: string): Promise<void> {
  await api.delete(`/catalogos/plantillas/${id}`);
}

export async function applyPlantilla(
  id: string,
  targetFolderId: string,
): Promise<ApplyPlantillaResult> {
  const { data } = await api.post<ApplyPlantillaResult>(
    `/catalogos/plantillas/${id}/aplicar`,
    { targetFolderId },
  );
  return data;
}

export interface ListMetadatosCamposParams {
  tipoDocumentalId?: string;
  tipoDocumentalCodigo?: string;
  soloActivos?: boolean;
  incluirGlobales?: boolean;
  soloFiltrables?: boolean;
}

export async function listMetadatosCampos(
  params: ListMetadatosCamposParams = {},
): Promise<CatMetadatoCampo[]> {
  const { data } = await api.get<CatMetadatoCampo[]>("/catalogos/metadatos", {
    params,
  });
  return data;
}

export async function createMetadatoCampo(payload: {
  tipoDocumentalId?: string | null;
  clave: string;
  etiqueta: string;
  descripcion?: string;
  tipoDato: MetadatoTipoDato;
  opciones?: string[];
  obligatorio?: boolean;
  filtrable?: boolean;
  visibleEnTabla?: boolean;
  orden?: number;
  activo?: boolean;
}): Promise<CatMetadatoCampo> {
  const { data } = await api.post<CatMetadatoCampo>(
    "/catalogos/metadatos",
    payload,
  );
  return data;
}

export async function updateMetadatoCampo(
  id: string,
  payload: {
    tipoDocumentalId?: string | null;
    etiqueta?: string;
    descripcion?: string;
    tipoDato?: MetadatoTipoDato;
    opciones?: string[];
    obligatorio?: boolean;
    filtrable?: boolean;
    visibleEnTabla?: boolean;
    orden?: number;
    activo?: boolean;
  },
): Promise<CatMetadatoCampo> {
  const { data } = await api.patch<CatMetadatoCampo>(
    `/catalogos/metadatos/${id}`,
    payload,
  );
  return data;
}

export async function deleteMetadatoCampo(id: string): Promise<void> {
  await api.delete(`/catalogos/metadatos/${id}`);
}

export interface PreviewCorrelativoParams {
  entidad?: CorrelativoEntidad;
  tipoDocumental?: string;
  area?: string;
}

export async function previewCorrelativo(
  params: PreviewCorrelativoParams,
): Promise<CorrelativoPreviewResponse> {
  const { data } = await api.get<CorrelativoPreviewResponse>(
    "/catalogos/correlativos/preview",
    { params },
  );
  return data;
}

export async function listCorrelativosSeries(): Promise<CatCorrelativoSerie[]> {
  const { data } = await api.get<CatCorrelativoSerie[]>(
    "/catalogos/correlativos",
  );
  return data;
}

export async function createCorrelativoSerie(payload: {
  nombre: string;
  entidad: CorrelativoEntidad;
  tipoDocumentalId?: string | null;
  areaId?: string | null;
  prefijo: string;
  formato: string;
  reinicio?: CorrelativoReinicio;
  numeroInicial?: number;
  autoAsignar?: boolean;
  permitirManual?: boolean;
  activo?: boolean;
}): Promise<CatCorrelativoSerie> {
  const { data } = await api.post<CatCorrelativoSerie>(
    "/catalogos/correlativos",
    payload,
  );
  return data;
}

export async function updateCorrelativoSerie(
  id: string,
  payload: {
    nombre?: string;
    tipoDocumentalId?: string | null;
    areaId?: string | null;
    prefijo?: string;
    formato?: string;
    reinicio?: CorrelativoReinicio;
    numeroInicial?: number;
    autoAsignar?: boolean;
    permitirManual?: boolean;
    activo?: boolean;
  },
): Promise<CatCorrelativoSerie> {
  const { data } = await api.patch<CatCorrelativoSerie>(
    `/catalogos/correlativos/${id}`,
    payload,
  );
  return data;
}

export async function ajustarContadorCorrelativo(
  id: string,
  payload: { ultimoNumero: number; periodo?: number },
): Promise<CatCorrelativoSerie> {
  const { data } = await api.post<CatCorrelativoSerie>(
    `/catalogos/correlativos/${id}/ajustar-contador`,
    payload,
  );
  return data;
}

export async function deleteCorrelativoSerie(id: string): Promise<void> {
  await api.delete(`/catalogos/correlativos/${id}`);
}
