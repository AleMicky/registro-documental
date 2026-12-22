import { api } from "@/lib/api";
import type {
  CatMatrizCodificacion,
  CreateMatrizCodificacionPayload,
} from "../types/catalogos-maestros.types";

export async function listMatrizCodificacion(soloActivos = false) {
  const { data } = await api.get<CatMatrizCodificacion[]>(
    "/catalogos/matriz-codificacion",
    { params: { soloActivos } },
  );
  return data;
}

export async function createMatrizCodificacion(
  payload: CreateMatrizCodificacionPayload,
) {
  const { data } = await api.post<CatMatrizCodificacion>(
    "/catalogos/matriz-codificacion",
    payload,
  );
  return data;
}
