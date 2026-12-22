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
  especialidadCodigo: ALL_VALUE,
  etapaCodigo: ALL_VALUE,
  confidencialidad: ALL_VALUE,
  estado: ALL_VALUE,
  expedienteId: ALL_VALUE,
  palabraClave: "",
  soloVigentes: false,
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
    especialidadCodigo:
      values.especialidadCodigo !== ALL_VALUE
        ? values.especialidadCodigo
        : undefined,
    etapaCodigo:
      values.etapaCodigo !== ALL_VALUE ? values.etapaCodigo : undefined,
    confidencialidad:
      values.confidencialidad !== ALL_VALUE
        ? values.confidencialidad
        : undefined,
    estado: values.estado !== ALL_VALUE ? values.estado : undefined,
    expedienteId:
      values.expedienteId !== ALL_VALUE ? values.expedienteId : undefined,
    palabraClave: values.palabraClave.trim() || undefined,
    soloVigentes: values.soloVigentes ? true : undefined,
  };
}

export function buildActiveFilterChips(
  params: BuscarDocumentosParams,
  catalogTipos: CatTipoDocumental[],
  expedientes: Expediente[],
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (params.q) {
    chips.push({ id: "field:q", kind: "field", key: "q", label: "Texto", value: params.q });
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
  if (params.especialidadCodigo) {
    chips.push({
      id: "field:especialidadCodigo",
      kind: "field",
      key: "especialidadCodigo",
      label: "Especialidad",
      value: params.especialidadCodigo,
    });
  }
  if (params.etapaCodigo) {
    chips.push({
      id: "field:etapaCodigo",
      kind: "field",
      key: "etapaCodigo",
      label: "Etapa",
      value: params.etapaCodigo,
    });
  }
  if (params.confidencialidad) {
    chips.push({
      id: "field:confidencialidad",
      kind: "field",
      key: "confidencialidad",
      label: "Confidencialidad",
      value:
        DOCUMENTO_CONFIDENCIALIDAD_LABELS[
          params.confidencialidad as DocumentoConfidencialidad
        ] ?? params.confidencialidad,
    });
  }
  if (params.estado) {
    chips.push({
      id: "field:estado",
      kind: "field",
      key: "estado",
      label: "Estado",
      value:
        DOCUMENTO_ESTADO_LABELS[params.estado as DocumentoEstado] ??
        params.estado,
    });
  }
  if (params.soloVigentes) {
    chips.push({
      id: "field:soloVigentes",
      kind: "field",
      key: "soloVigentes",
      label: "Vigencia",
      value: "Solo vigentes",
    });
  }
  if (params.palabraClave) {
    chips.push({
      id: "field:palabraClave",
      kind: "field",
      key: "palabraClave",
      label: "Palabra clave",
      value: params.palabraClave,
    });
  }
  if (params.expedienteId) {
    const exp = expedientes.find((e) => e.id === params.expedienteId);
    chips.push({
      id: "field:expedienteId",
      kind: "field",
      key: "expedienteId",
      label: "Proyecto",
      value: exp ? exp.codigo : params.expedienteId,
    });
  }

  return chips;
}
