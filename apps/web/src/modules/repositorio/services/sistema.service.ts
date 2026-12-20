import { api } from "@/lib/api";
import type { RepositorioSistemaEstadoResponse } from "../types/sistema.types";

export async function getSistemaEstado(): Promise<RepositorioSistemaEstadoResponse> {
  const { data } = await api.get<RepositorioSistemaEstadoResponse>(
    "/repositorio/sistema/estado",
  );
  return data;
}
