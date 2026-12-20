import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ajustarContadorCorrelativo,
  applyPlantilla,
  createArea,
  createCorrelativoSerie,
  createMetadatoCampo,
  createPlantilla,
  createTipoDocumental,
  deleteArea,
  deleteCorrelativoSerie,
  deleteMetadatoCampo,
  deletePlantilla,
  deleteTipoDocumental,
  getRetencionAlertas,
  listAreas,
  listCorrelativosSeries,
  listMetadatosCampos,
  listPlantillas,
  listTiposDocumentales,
  previewCorrelativo,
  updateArea,
  updateCorrelativoSerie,
  updateMetadatoCampo,
  updatePlantilla,
  updateTipoDocumental,
  type ListMetadatosCamposParams,
  type PreviewCorrelativoParams,
} from "../services/catalogos.service";
import type {
  CorrelativoReinicio,
  DisposicionFinal,
  MetadatoTipoDato,
  PlantillaCarpetaNodo,
} from "../types/catalogos.types";

export const catalogosKeys = {
  areas: (soloActivos = false) => ["catalogos", "areas", soloActivos] as const,
  tipos: (soloActivos = false) => ["catalogos", "tipos", soloActivos] as const,
  retencionAlertas: ["catalogos", "retencion", "alertas"] as const,
  plantillas: (soloActivos = false) =>
    ["catalogos", "plantillas", soloActivos] as const,
  metadatos: (params: ListMetadatosCamposParams = {}) =>
    ["catalogos", "metadatos", params] as const,
  correlativos: ["catalogos", "correlativos"] as const,
  correlativoPreview: (params: PreviewCorrelativoParams) =>
    ["catalogos", "correlativos", "preview", params] as const,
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

export function useMetadatosCamposQuery(
  params: ListMetadatosCamposParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: catalogosKeys.metadatos(params),
    queryFn: () => listMetadatosCampos(params),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateMetadatoCampoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMetadatoCampo,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "metadatos"] });
    },
  });
}

export function useUpdateMetadatoCampoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        tipoDocumentalId?: string | null;
        etiqueta?: string;
        descripcion?: string;
        tipoDato?: MetadatoTipoDato;
        opciones?: string[];
        obligatorio?: boolean;
        filtrable?: boolean;
        visibleEnTabla?: boolean;
        orden?: number;
        activo?: boolean;
      };
    }) => updateMetadatoCampo(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "metadatos"] });
    },
  });
}

export function useDeleteMetadatoCampoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMetadatoCampo,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["catalogos", "metadatos"] });
    },
  });
}

export function useCorrelativosSeriesQuery(enabled = true) {
  return useQuery({
    queryKey: catalogosKeys.correlativos,
    queryFn: listCorrelativosSeries,
    enabled,
  });
}

export function usePreviewCorrelativoQuery(
  params: PreviewCorrelativoParams,
  enabled = true,
) {
  return useQuery({
    queryKey: catalogosKeys.correlativoPreview(params),
    queryFn: () => previewCorrelativo(params),
    enabled,
    staleTime: 10_000,
  });
}

export function useCreateCorrelativoSerieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCorrelativoSerie,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}

export function useUpdateCorrelativoSerieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        nombre?: string;
        tipoDocumentalId?: string | null;
        areaId?: string | null;
        prefijo?: string;
        formato?: string;
        reinicio?: CorrelativoReinicio;
        numeroInicial?: number;
        autoAsignar?: boolean;
        permitirManual?: boolean;
        activo?: boolean;
      };
    }) => updateCorrelativoSerie(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}

export function useAjustarContadorCorrelativoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { ultimoNumero: number; periodo?: number };
    }) => ajustarContadorCorrelativo(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}

export function useDeleteCorrelativoSerieMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCorrelativoSerie,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogosKeys.correlativos });
    },
  });
}
