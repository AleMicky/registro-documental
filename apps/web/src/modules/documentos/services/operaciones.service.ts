import { api } from "@/lib/api";
import type { Documento } from "../types/documento.types";
import type {
  CatalogarDocumentoPayload,
  FolderDocumentsResponse,
  MoveDocumentoPayload,
} from "../types/operaciones.types";

export async function listDocumentosByFolder(
  folderId: string,
  siteId?: string | null,
): Promise<FolderDocumentsResponse> {
  const { data } = await api.get<FolderDocumentsResponse>(
    `/documentos/by-folder/${encodeURIComponent(folderId)}`,
    {
      params: siteId ? { siteId } : undefined,
    },
  );
  return data;
}

export async function catalogarDocumento(
  payload: CatalogarDocumentoPayload,
): Promise<Documento> {
  const { data } = await api.post<Documento>("/documentos/catalogar", payload);
  return data;
}

export async function moverDocumento(
  id: string,
  payload: MoveDocumentoPayload,
): Promise<Documento> {
  const { data } = await api.post<Documento>(
    `/documentos/${id}/mover`,
    payload,
  );
  return data;
}
