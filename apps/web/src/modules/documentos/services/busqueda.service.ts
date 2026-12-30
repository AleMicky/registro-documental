import { api } from "@/lib/api";
import type {
  BuscarDocumentosParams,
  ConteosBusqueda,
  SearchDocumentosResponse,
  SitioBusqueda,
} from "../types/busqueda.types";

export async function buscarDocumentos(
  params: BuscarDocumentosParams,
): Promise<SearchDocumentosResponse> {
  const { data } = await api.get<SearchDocumentosResponse>(
    "/documentos/buscar",
    { params },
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
