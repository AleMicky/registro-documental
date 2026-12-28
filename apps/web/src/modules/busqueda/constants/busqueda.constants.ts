import {
  type BuscarDocumentosFormValues,
  type BuscarDocumentosParams,
} from "@/modules/documentos";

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
  revision: "",
  fechaDesde: "",
  fechaHasta: "",
};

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
    revision: values.revision.trim() || undefined,
    fechaDesde: values.fechaDesde || undefined,
    fechaHasta: values.fechaHasta || undefined,
  };
}
