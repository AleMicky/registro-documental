import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyPlantilla,
  createArea,
  createPlantilla,
  createTipoDocumental,
  deleteArea,
  deletePlantilla,
  deleteTipoDocumental,
  getRetencionAlertas,
  listAreas,
  listPlantillas,
  listTiposDocumentales,
  updateArea,
  updatePlantilla,
  updateTipoDocumental,
} from "../services/catalogos.service";
import type {
  DisposicionFinal,
  PlantillaCarpetaNodo,
} from "../types/catalogos.types";

export const catalogosKeys = {
  areas: (soloActivos = false) => ["catalogos", "areas", soloActivos] as const,
  tipos: (soloActivos = false) => ["catalogos", "tipos", soloActivos] as const,
  retencionAlertas: ["catalogos", "retencion", "alertas"] as const,
  plantillas: (soloActivos = false) =>
    ["catalogos", "plantillas", soloActivos] as const,
};

export function useAreasQuery(soloActivos = false, enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.areas(soloActivos),
    queryFn: () => listAreas(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateAreaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createArea,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "areas"] });
    },
  });
}

export function useUpdateAreaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        nombre?: string;
        sigla?: string;
        descripcion?: string;
        orden?: number;
        activo?: boolean;
      };
    }) => updateArea(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "areas"] });
    },
  });
}

export function useDeleteAreaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteArea,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "areas"] });
    },
  });
}

export function useTiposDocumentalesQuery(soloActivos = false, enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.tipos(soloActivos),
    queryFn: () => listTiposDocumentales(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateTipoDocumentalMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTipoDocumental,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "tipos"] });
      void qc.invalidateQueries({ queryKey: catalogosKeys.retencionAlertas });
    },
  });
}

export function useUpdateTipoDocumentalMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        nombre?: string;
        prefijoCodigo?: string;
        descripcion?: string;
        plazoRetencionAnios?: number | null;
        disposicionFinal?: DisposicionFinal | null;
        activo?: boolean;
      };
    }) => updateTipoDocumental(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "tipos"] });
      void qc.invalidateQueries({ queryKey: catalogosKeys.retencionAlertas });
    },
  });
}

export function useDeleteTipoDocumentalMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTipoDocumental,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "tipos"] });
      void qc.invalidateQueries({ queryKey: catalogosKeys.retencionAlertas });
    },
  });
}

export function useRetencionAlertasQuery(enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.retencionAlertas,
    queryFn: getRetencionAlertas,
    enabled,
  });
}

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
      payload: {
        nombre?: string;
        descripcion?: string;
        estructura?: PlantillaCarpetaNodo[];
        activo?: boolean;
      };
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
