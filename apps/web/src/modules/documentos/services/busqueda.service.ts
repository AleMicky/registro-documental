import { api } from "@/lib/api";
import type {
  BuscarDocumentosParams,
  SearchDocumentosResponse,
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

/** Claves de los metadatos que pide el formulario en los sitios del usuario. */
export async function listCamposDeFormulario(): Promise<string[]> {
  const { data } = await api.get<string[]>("/documentos/buscar/campos");
  return data;
}
