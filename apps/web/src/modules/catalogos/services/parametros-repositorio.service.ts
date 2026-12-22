import { api } from "@/lib/api";

export interface CatParametroRepositorio {
  id: string;
  clave: string;
  valor: string;
  categoria: string;
  descripcion: string | null;
  activo: boolean;
}

export interface UpsertParametroPayload {
  clave: string;
  valor: string;
  categoria?: string;
  descripcion?: string;
}

export async function listParametrosRepositorio(soloActivos = false) {
  const { data } = await api.get<CatParametroRepositorio[]>(
    "/catalogos/parametros",
    { params: { soloActivos } },
  );
  return data;
}

export async function upsertParametroRepositorio(
  payload: UpsertParametroPayload,
) {
  const { data } = await api.put<CatParametroRepositorio>(
    "/catalogos/parametros",
    payload,
  );
  return data;
}
