import { api } from "@/lib/api";
import type {
  ApplyPlantillaResult,
  CatPlantillaCarpeta,
  CreatePlantillaPayload,
  UpdatePlantillaPayload,
} from "../types/plantillas.types";

export async function listPlantillas(
  soloActivos = false,
): Promise<CatPlantillaCarpeta[]> {
  const { data } = await api.get<CatPlantillaCarpeta[]>(
    "/catalogos/plantillas",
    { params: { soloActivos } },
  );
  return data;
}

export async function createPlantilla(
  payload: CreatePlantillaPayload,
): Promise<CatPlantillaCarpeta> {
  const { data } = await api.post<CatPlantillaCarpeta>(
    "/catalogos/plantillas",
    payload,
  );
  return data;
}

export async function updatePlantilla(
  id: string,
  payload: UpdatePlantillaPayload,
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
