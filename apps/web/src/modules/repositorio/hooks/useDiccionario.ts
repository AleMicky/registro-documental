import { useQuery } from "@tanstack/react-query";
import {
  listDictionaryAspects,
  listDictionaryTypes,
} from "../services/diccionario.service";
import { repositorioKeys } from "./repositorio.keys";

export function useDictionaryTypesQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.dictionaryTypes,
    queryFn: listDictionaryTypes,
    enabled,
  });
}

export function useDictionaryAspectsQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.dictionaryAspects,
    queryFn: listDictionaryAspects,
    enabled,
  });
}
