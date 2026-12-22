import type { CatTipoDocumental } from "@/modules/catalogos";
import {
  type BuscarDocumentosFormValues,
  type BuscarDocumentosParams,
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_ESTADO_LABELS,
  type DocumentoConfidencialidad,
  type DocumentoEstado,
} from "@/modules/documentos";
import type { Expediente } from "@/modules/expedientes";

export const ALL_VALUE = "ALL";

export const DEFAULT_BUSQUEDA_FORM_VALUES: BuscarDocumentosFormValues = {
  q: "",
  tipoDocumental: ALL_VALUE,
  confidencialidad: ALL_VALUE,
  estado: ALL_VALUE,
  expedienteId: ALL_VALUE,
};

export interface ActiveFilterChip {
  id: string;
  kind: "field";
  key: string;
  label: string;
  value: string;
}

export function buildBusquedaParams(
  values: BuscarDocumentosFormValues,
): BuscarDocumentosParams {
  return {
    q: values.q.trim() || undefined,
    tipoDocumental:
      values.tipoDocumental !== ALL_VALUE ? values.tipoDocumental : undefined,
    confidencialidad:
      values.confidencialidad !== ALL_VALUE
        ? (values.confidencialidad as DocumentoConfidencialidad)
        : undefined,
    estado:
      values.estado !== ALL_VALUE
        ? (values.estado as DocumentoEstado)
        : undefined,
    expedienteId:
      values.expedienteId !== ALL_VALUE ? values.expedienteId : undefined,
  };
}

export function buildActiveFilterChips(
  params: BuscarDocumentosParams,
  catalogTipos: CatTipoDocumental[],
  expedientes: Expediente[],
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (params.q) {
    chips.push({
      id: "field:q",
      kind: "field",
      key: "q",
      label: "Texto",
      value: params.q,
    });
  }

  if (params.tipoDocumental) {
    const tipoNombre =
      catalogTipos.find((t) => t.codigo === params.tipoDocumental)?.nombre ??
      params.tipoDocumental;
    chips.push({
      id: "field:tipoDocumental",
      kind: "field",
      key: "tipoDocumental",
      label: "Tipo",
      value: tipoNombre,
    });
  }

  if (params.confidencialidad) {
    chips.push({
      id: "field:confidencialidad",
      kind: "field",
      key: "confidencialidad",
      label: "Confidencialidad",
      value: DOCUMENTO_CONFIDENCIALIDAD_LABELS[params.confidencialidad],
    });
  }

  if (params.estado) {
    chips.push({
      id: "field:estado",
      kind: "field",
      key: "estado",
      label: "Estado",
      value: DOCUMENTO_ESTADO_LABELS[params.estado],
    });
  }

  if (params.expedienteId) {
    const exp = expedientes.find((e) => e.id === params.expedienteId);
    chips.push({
      id: "field:expedienteId",
      kind: "field",
      key: "expedienteId",
      label: "Expediente",
      value: exp ? exp.codigo : params.expedienteId,
    });
  }

  return chips;
}
