import { api } from "@/lib/api";
import type {
  AlfrescoFolderPermissions,
  AlfrescoHealthStatus,
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoUserSite,
} from "../types/alfresco.types";

export async function checkAlfrescoHealth(): Promise<AlfrescoHealthStatus> {
  const { data } = await api.get<AlfrescoHealthStatus>("/alfresco/health");
  return data;
}

export async function listMyAlfrescoSpaces(): Promise<AlfrescoUserSite[]> {
  const { data } = await api.get<AlfrescoUserSite[]>("/alfresco/my-spaces");
  return data;
}

export async function getAlfrescoNode(nodeId: string): Promise<AlfrescoNode> {
  const { data } = await api.get<AlfrescoNode>(
    `/alfresco/nodes/${encodeURIComponent(nodeId)}`,
  );
  return data;
}

export async function listAlfrescoSubfolders(
  folderId: string,
): Promise<AlfrescoNodeList> {
  const { data } = await api.get<AlfrescoNodeList>(
    `/alfresco/nodes/${encodeURIComponent(folderId)}/children`,
    {
      params: {
        where: "(isFolder=true)",
        maxItems: 200,
      },
    },
  );
  return data;
}

export async function checkAlfrescoFolderPermissions(
  folderId: string,
  siteId?: string | null,
): Promise<AlfrescoFolderPermissions> {
  const { data } = await api.get<AlfrescoFolderPermissions>(
    `/alfresco/folders/${encodeURIComponent(folderId)}/permissions`,
    {
      params: siteId ? { siteId } : undefined,
    },
  );
  return data;
}

export async function openAlfrescoNodeInViewer(nodeId: string): Promise<void> {
  const response = await api.get<Blob>(
    `/alfresco/documents/${encodeURIComponent(nodeId)}/content`,
    {
      params: { attachment: false },
      responseType: "blob",
    },
  );

  const rawContentType = response.headers["content-type"];
  const contentType =
    typeof rawContentType === "string"
      ? rawContentType
      : response.data.type || "application/octet-stream";
  const blob = new Blob([response.data], { type: contentType });
  const blobUrl = URL.createObjectURL(blob);

  const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
  if (!opened) {
    const link = document.createElement("a");
    link.href = blobUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60_000);
}
