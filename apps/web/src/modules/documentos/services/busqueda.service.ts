import { api } from "@/lib/api";
import type {
  BuscarDocumentosParams,
  ConteosBusqueda,
  FragmentosBusqueda,
  SearchDocumentosResponse,
  SitioBusqueda,
} from "../types/busqueda.types";

export async function buscarDocumentos(
  params: BuscarDocumentosParams,
  signal?: AbortSignal,
): Promise<SearchDocumentosResponse> {
  const { data } = await api.get<SearchDocumentosResponse>(
    "/documentos/buscar",
    { params, signal },
  );
  return data;
}

/** Partes del contenido donde aparece el texto buscado. */
export async function listFragmentosBusqueda(
  q: string,
  nodos: string[],
  signal?: AbortSignal,
): Promise<FragmentosBusqueda> {
  const { data } = await api.get<FragmentosBusqueda>(
    "/documentos/buscar/fragmentos",
    { params: { q, nodos: nodos.join(",") }, signal },
  );
  return data;
}

/** Valores en uso de un metadato de tipo lista. */
export async function listValoresMetadato(clave: string): Promise<string[]> {
  const { data } = await api.get<string[]>(
    `/documentos/buscar/valores/${encodeURIComponent(clave)}`,
  );
  return data;
}

/** Sitios del usuario con los metadatos que pide su formulario. */
export async function listSitiosBusqueda(): Promise<SitioBusqueda[]> {
  const { data } = await api.get<SitioBusqueda[]>("/documentos/buscar/sitios");
  return data;
}

export async function contarBusqueda(
  params: BuscarDocumentosParams,
): Promise<ConteosBusqueda> {
  const { data } = await api.get<ConteosBusqueda>(
    "/documentos/buscar/conteos",
    { params },
  );
  return data;
}
