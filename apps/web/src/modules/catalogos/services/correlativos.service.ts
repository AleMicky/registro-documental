import { api } from "@/lib/api";
import type {
  AjustarContadorCorrelativoPayload,
  CatCorrelativoSerie,
  CorrelativoPreviewResponse,
  CreateCorrelativoSeriePayload,
  PreviewCorrelativoParams,
  UpdateCorrelativoSeriePayload,
} from "../types/correlativos.types";

export type { PreviewCorrelativoParams };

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

export async function createCorrelativoSerie(
  payload: CreateCorrelativoSeriePayload,
): Promise<CatCorrelativoSerie> {
  const { data } = await api.post<CatCorrelativoSerie>(
    "/catalogos/correlativos",
    payload,
  );
  return data;
}

export async function updateCorrelativoSerie(
  id: string,
  payload: UpdateCorrelativoSeriePayload,
): Promise<CatCorrelativoSerie> {
  const { data } = await api.patch<CatCorrelativoSerie>(
    `/catalogos/correlativos/${id}`,
    payload,
  );
  return data;
}

export async function ajustarContadorCorrelativo(
  id: string,
  payload: AjustarContadorCorrelativoPayload,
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
