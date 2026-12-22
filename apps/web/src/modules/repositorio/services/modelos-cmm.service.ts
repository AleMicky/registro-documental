import { api } from "@/lib/api";
import type {
  RepoCmmModel,
  RepoCmmModelDetail,
  RepoDictionaryClass,
} from "../types/modelos-cmm.types";

export async function listCmmModels(): Promise<RepoCmmModel[]> {
  const { data } = await api.get<RepoCmmModel[]>("/repositorio/modelos-cmm");
  return data;
}

export async function getCmmModelDetail(
  modelName: string,
): Promise<RepoCmmModelDetail> {
  const { data } = await api.get<RepoCmmModelDetail>(
    `/repositorio/modelos-cmm/${encodeURIComponent(modelName)}`,
  );
  return data;
}

export async function createCmmModel(payload: {
  name: string;
  namespacePrefix: string;
  namespaceUri: string;
  description?: string;
}): Promise<RepoCmmModel> {
  const { data } = await api.post<RepoCmmModel>(
    "/repositorio/modelos-cmm",
    payload,
  );
  return data;
}

export async function updateCmmModelStatus(
  modelName: string,
  status: "ACTIVE" | "DRAFT",
): Promise<RepoCmmModel> {
  const { data } = await api.patch<RepoCmmModel>(
    `/repositorio/modelos-cmm/${encodeURIComponent(modelName)}/estado`,
    { status },
  );
  return data;
}

export async function deleteCmmModel(modelName: string): Promise<void> {
  await api.delete(
    `/repositorio/modelos-cmm/${encodeURIComponent(modelName)}`,
  );
}

export async function listDictionaryTypes(): Promise<RepoDictionaryClass[]> {
  const { data } = await api.get<RepoDictionaryClass[]>(
    "/repositorio/diccionario/tipos",
  );
  return data;
}

export async function listDictionaryAspects(): Promise<RepoDictionaryClass[]> {
  const { data } = await api.get<RepoDictionaryClass[]>(
    "/repositorio/diccionario/aspectos",
  );
  return data;
}
