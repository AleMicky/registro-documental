import type { BuscarDocumentosParams } from "../types/busqueda.types";
import type { ListDocumentosParams } from "../types/documento.types";

export const DOCUMENTOS_QUERY_KEY = ["documentos"] as const;

export const documentosKeys = {
  all: DOCUMENTOS_QUERY_KEY,
  list: (params: ListDocumentosParams) =>
    [...DOCUMENTOS_QUERY_KEY, params] as const,
  detail: (id: string | null) =>
    [...DOCUMENTOS_QUERY_KEY, "detail", id] as const,
  byFolder: (folderId: string | null, siteId?: string | null) =>
    [...DOCUMENTOS_QUERY_KEY, "by-folder", folderId, siteId ?? ""] as const,
  versions: (documentoId: string | null) =>
    [...DOCUMENTOS_QUERY_KEY, documentoId, "versions"] as const,
  relaciones: (documentoId: string) =>
    [...DOCUMENTOS_QUERY_KEY, documentoId, "relaciones"] as const,
  estadoIa: ["ia-estado"] as const,
  tiposRelacion: ["documentos-tipos-relacion"] as const,
  // Fuera de `all`: no hace falta regenerarlas al invalidar listados.
  miniatura: (nodeId: string, version: string) =>
    ["documentos-miniatura", nodeId, version] as const,
  sitiosBusqueda: [...DOCUMENTOS_QUERY_KEY, "sitios-busqueda"] as const,
  conteos: (params: BuscarDocumentosParams) =>
    [...DOCUMENTOS_QUERY_KEY, "conteos", params] as const,
  valores: (clave: string) =>
    [...DOCUMENTOS_QUERY_KEY, "valores", clave] as const,
  buscar: (params: BuscarDocumentosParams) =>
    [...DOCUMENTOS_QUERY_KEY, "buscar", params] as const,
  fragmentos: (q: string, nodos: string[]) =>
    [...DOCUMENTOS_QUERY_KEY, "fragmentos", q, nodos] as const,
};
