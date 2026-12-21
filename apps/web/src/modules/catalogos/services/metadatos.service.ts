import { api } from "@/lib/api";
import type {
  CatMetadatoCampo,
  CreateMetadatoCampoPayload,
  ListMetadatosCamposParams,
  UpdateMetadatoCampoPayload,
} from "../types/metadatos.types";

export type { ListMetadatosCamposParams };

export async function listMetadatosCampos(
  params: ListMetadatosCamposParams = {},
): Promise<CatMetadatoCampo[]> {
  const { data } = await api.get<CatMetadatoCampo[]>("/catalogos/metadatos", {
    params,
  });
  return data;
}

export async function createMetadatoCampo(
  payload: CreateMetadatoCampoPayload,
): Promise<CatMetadatoCampo> {
  const { data } = await api.post<CatMetadatoCampo>(
    "/catalogos/metadatos",
    payload,
  );
  return data;
}

export async function updateMetadatoCampo(
  id: string,
  payload: UpdateMetadatoCampoPayload,
): Promise<CatMetadatoCampo> {
  const { data } = await api.patch<CatMetadatoCampo>(
    `/catalogos/metadatos/${id}`,
    payload,
  );
  return data;
}

export async function deleteMetadatoCampo(id: string): Promise<void> {
  await api.delete(`/catalogos/metadatos/${id}`);
}
