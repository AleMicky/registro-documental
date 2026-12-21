import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyPlantilla,
  createPlantilla,
  deletePlantilla,
  listPlantillas,
  updatePlantilla,
} from "../services/plantillas.service";
import type { UpdatePlantillaPayload } from "../types/plantillas.types";
import { catalogosKeys } from "./catalogos.keys";

export function usePlantillasQuery(soloActivos = false, enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.plantillas(soloActivos),
    queryFn: () => listPlantillas(soloActivos),
    enabled,
  });
}

export function useCreatePlantillaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPlantilla,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "plantillas"] });
    },
  });
}

export function useUpdatePlantillaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdatePlantillaPayload;
    }) => updatePlantilla(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "plantillas"] });
    },
  });
}

export function useDeletePlantillaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deletePlantilla,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "plantillas"] });
    },
  });
}

export function useApplyPlantillaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      targetFolderId,
    }: {
      id: string;
      targetFolderId: string;
    }) => applyPlantilla(id, targetFolderId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["repositorio", "children"] });
      void qc.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}
