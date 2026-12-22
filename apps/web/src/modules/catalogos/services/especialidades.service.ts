import { api } from "@/lib/api";
import type {
  CatEspecialidad,
  CreateEspecialidadPayload,
} from "../types/catalogos-maestros.types";

export async function listEspecialidades(soloActivos = false, siteId?: string) {
  const { data } = await api.get<CatEspecialidad[]>(
    "/catalogos/especialidades",
    { params: { soloActivos, ...(siteId ? { siteId } : {}) } },
  );
  return data;
}

export async function createEspecialidad(payload: CreateEspecialidadPayload) {
  const { data } = await api.post<CatEspecialidad>(
    "/catalogos/especialidades",
    payload,
  );
  return data;
}

export async function toggleEspecialidadActivo(id: string, activo: boolean) {
  const { data } = await api.patch<CatEspecialidad>(
    `/catalogos/especialidades/${id}`,
    { activo },
  );
  return data;
}

export async function deleteEspecialidad(id: string) {
  await api.delete(`/catalogos/especialidades/${id}`);
}
