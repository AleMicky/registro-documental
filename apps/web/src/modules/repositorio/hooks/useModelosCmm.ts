import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCmmModel,
  deleteCmmModel,
  getCmmModelDetail,
  listCmmModels,
  listDictionaryAspects,
  listDictionaryTypes,
  updateCmmModelStatus,
} from "../services/modelos-cmm.service";
import { repositorioKeys } from "./repositorio.keys";

export function useCmmModelsQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.cmmModels,
    queryFn: listCmmModels,
    enabled,
  });
}

export function useCmmModelDetailQuery(modelName: string | null) {
  return useQuery({
    queryKey: repositorioKeys.cmmModelDetail(modelName ?? ""),
    queryFn: () => getCmmModelDetail(modelName!),
    enabled: Boolean(modelName),
  });
}

export function useCreateCmmModelMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCmmModel,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.cmmModels,
      });
    },
  });
}

export function useUpdateCmmModelStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      modelName,
      status,
    }: {
      modelName: string;
      status: "ACTIVE" | "DRAFT";
    }) => updateCmmModelStatus(modelName, status),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.cmmModels,
      });
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.cmmModelDetail(variables.modelName),
      });
    },
  });
}

export function useDeleteCmmModelMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCmmModel,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.cmmModels,
      });
    },
  });
}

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
