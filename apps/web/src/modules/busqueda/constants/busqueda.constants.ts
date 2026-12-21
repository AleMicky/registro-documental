import type { CatMetadatoCampo, CatTipoDocumental } from "@/modules/catalogos";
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
  area: "",
  tipoDocumental: ALL_VALUE,
  confidencialidad: ALL_VALUE,
  estado: ALL_VALUE,
  expedienteId: ALL_VALUE,
};

export interface ActiveFilterChip {
  id: string;
  kind: "field" | "meta";
  key: string;
  label: string;
  value: string;
}

export function dedupeFiltrableCampos(
  campos: CatMetadatoCampo[],
): CatMetadatoCampo[] {
  const byKey = new Map<string, CatMetadatoCampo>();
  for (const campo of campos) {
    const prev = byKey.get(campo.clave);
    if (!prev || campo.tipoDocumentalId !== null) {
      byKey.set(campo.clave, campo);
    }
  }
  return Array.from(byKey.values());
}

export function buildBusquedaParams(
  values: BuscarDocumentosFormValues,
  metaFilterValues: Record<string, string>,
  filtrableMetaCampos: CatMetadatoCampo[],
): BuscarDocumentosParams {
  const activeKeys = new Set(filtrableMetaCampos.map((c) => c.clave));
  const cleanedMeta: Record<string, string> = {};

  for (const [k, v] of Object.entries(metaFilterValues)) {
    if (activeKeys.has(k) && v.trim() && v !== ALL_VALUE) {
      cleanedMeta[k] = v.trim();
    }
  }

  return {
    q: values.q.trim() || undefined,
    area: values.area.trim() || undefined,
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
    meta:
      Object.keys(cleanedMeta).length > 0
        ? JSON.stringify(cleanedMeta)
        : undefined,
  };
}

export function buildActiveFilterChips(
  params: BuscarDocumentosParams,
  catalogTipos: CatTipoDocumental[],
  expedientes: Expediente[],
  filtrableMetaCampos: CatMetadatoCampo[],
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

  if (params.area) {
    chips.push({
      id: "field:area",
      kind: "field",
      key: "area",
      label: "Área",
      value: params.area,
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

  if (params.meta) {
    try {
      const parsed = JSON.parse(params.meta) as Record<string, string>;
      for (const [key, rawValue] of Object.entries(parsed)) {
        const campo = filtrableMetaCampos.find((c) => c.clave === key);
        const displayValue =
          campo?.tipoDato === "BOOLEANO"
            ? rawValue === "true"
              ? "Sí"
              : "No"
            : rawValue;
        chips.push({
          id: `meta:${key}`,
          kind: "meta",
          key,
          label: campo?.etiqueta ?? key,
          value: displayValue,
        });
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  return chips;
}
