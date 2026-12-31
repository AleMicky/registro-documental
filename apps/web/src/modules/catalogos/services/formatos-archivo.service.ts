import { api } from "@/lib/api";
import type {
  CatFormatoArchivo,
  CreateFormatoArchivoPayload,
} from "../types/catalogos-maestros.types";

export async function listFormatos(soloActivos = false) {
  const { data } = await api.get<CatFormatoArchivo[]>("/catalogos/formatos", {
    params: { soloActivos },
  });
  return data;
}

export async function getLimiteSubida() {
  const { data } = await api.get<{ maximoMb: number }>(
    "/catalogos/formatos/limite",
  );
  return data;
}

export async function createFormato(payload: CreateFormatoArchivoPayload) {
  const { data } = await api.post<CatFormatoArchivo>(
    "/catalogos/formatos",
    payload,
  );
  return data;
}

export async function toggleFormatoActivo(id: string, activo: boolean) {
  const { data } = await api.patch<CatFormatoArchivo>(
    `/catalogos/formatos/${id}`,
    { activo },
  );
  return data;
}

export async function deleteFormato(id: string) {
  await api.delete(`/catalogos/formatos/${id}`);
}
