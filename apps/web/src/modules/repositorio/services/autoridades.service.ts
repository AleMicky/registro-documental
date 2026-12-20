import { api } from "@/lib/api";
import type { RepositorioAutoridadesResponse } from "../types/autoridades.types";

export async function listAutoridades(): Promise<RepositorioAutoridadesResponse> {
  const { data } = await api.get<RepositorioAutoridadesResponse>(
    "/repositorio/autoridades",
  );
  return data;
}
