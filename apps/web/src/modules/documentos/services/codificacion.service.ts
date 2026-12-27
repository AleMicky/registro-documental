import { api } from "@/lib/api";

export interface PreviewCodigoParams {
  proyectoCodigo: string;
  etapaCodigo: string;
  especialidadCodigo: string;
  tipoDocumentalCodigo: string;
}

export interface PreviewCodigoResponse {
  codigoBase: string;
  revision: string;
  codigoCompleto: string;
  correlativo: string;
}

export interface SegmentoResueltoItem {
  orden: number;
  tipo: "PREFIJO_FIJO" | "METADATO" | "GESTION" | "CORRELATIVO" | "REVISION";
  etiqueta: string;
  campoClave: string | null;
  valor: string;
  completo: boolean;
  obligatorio: boolean;
  usaEnCorrelativo: boolean;
}

export interface PreviewCodigoDinamicoResponse {
  esquemaId: string;
  esquemaNombre: string;
  correlativoPorCarpeta: boolean;
  separador: string;
  codigoBase: string;
  revision: string;
  codigoCompleto: string;
  correlativo: string;
  claveCorrelativo: string;
  segmentosResueltos: SegmentoResueltoItem[];
  faltantes: string[];
  listoParaGenerar: boolean;
}

export async function previewCodigoDocumental(
  params: PreviewCodigoParams,
): Promise<PreviewCodigoResponse> {
  const { data } = await api.get<PreviewCodigoResponse>(
    "/documentos/codificacion/preview",
    { params },
  );
  return data;
}

export async function previewCodigoDinamico(
  valores: Record<string, unknown>,
  options?: { folderId?: string; esquemaId?: string },
): Promise<PreviewCodigoDinamicoResponse> {
  const { data } = await api.post<PreviewCodigoDinamicoResponse>(
    "/documentos/codificacion/preview-dinamico",
    { valores, folderId: options?.folderId, esquemaId: options?.esquemaId },
  );
  return data;
}
