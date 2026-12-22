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

export async function previewCodigoDocumental(
  params: PreviewCodigoParams,
): Promise<PreviewCodigoResponse> {
  const { data } = await api.get<PreviewCodigoResponse>(
    "/documentos/codificacion/preview",
    { params },
  );
  return data;
}
