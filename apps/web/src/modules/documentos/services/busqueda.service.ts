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
