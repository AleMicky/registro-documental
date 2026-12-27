import { api } from "@/lib/api";
import type { CatNivelConfidencialidadItem } from "./estados-confidencialidad.service";

export interface NivelConfidencialidadPayload {
  nombre: string;
  requiereAutorizacionEspecial: boolean;
  activo: boolean;
}

export async function createNivelConfidencialidad(
  payload: NivelConfidencialidadPayload & { codigo: string },
): Promise<CatNivelConfidencialidadItem> {
  const { data } = await api.post<CatNivelConfidencialidadItem>(
    "/catalogos/niveles-confidencialidad",
    payload,
  );
  return data;
}

export async function updateNivelConfidencialidad(
  id: string,
  payload: Partial<NivelConfidencialidadPayload>,
): Promise<CatNivelConfidencialidadItem> {
  const { data } = await api.patch<CatNivelConfidencialidadItem>(
    `/catalogos/niveles-confidencialidad/${id}`,
    payload,
  );
  return data;
}
