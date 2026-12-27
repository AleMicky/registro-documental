import { api } from "@/lib/api";

export async function fetchNodeThumbnail(nodeId: string): Promise<Blob> {
  const { data } = await api.get<Blob>(
    `/alfresco/documents/${encodeURIComponent(nodeId)}/thumbnail`,
    { responseType: "blob" },
  );
  return data;
}
