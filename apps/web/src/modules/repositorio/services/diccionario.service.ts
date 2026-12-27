import { api } from "@/lib/api";
import type { RepoDictionaryClass } from "../types/diccionario.types";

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
