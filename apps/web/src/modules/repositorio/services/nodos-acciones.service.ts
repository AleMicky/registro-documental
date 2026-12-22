import { api } from "@/lib/api";
import type { RepoNodeItem } from "../types/nodos.types";
import type {
  AlfrescoLockLifetime,
  AlfrescoLockType,
  RepoDownloadZipStatus,
  RepoNodeRendition,
  RepoNodeVersion,
  RepoNodeVersionList,
} from "../types/nodos-acciones.types";

export async function getRepoNodeDetail(nodeId: string): Promise<RepoNodeItem> {
  const { data } = await api.get<RepoNodeItem>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}`,
  );
  return data;
}

export async function moveRepoNode(
  nodeId: string,
  payload: { targetParentId: string; name?: string },
): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/mover`,
    payload,
  );
  return data;
}

export async function copyRepoNode(
  nodeId: string,
  payload: { targetParentId: string; name?: string },
): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/copiar`,
    payload,
  );
  return data;
}

export async function lockRepoNode(
  nodeId: string,
  payload?: {
    type?: AlfrescoLockType;
    lifetime?: AlfrescoLockLifetime;
    timeToExpire?: number;
  },
): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/bloquear`,
    payload ?? {},
  );
  return data;
}

export async function unlockRepoNode(nodeId: string): Promise<RepoNodeItem> {
  const { data } = await api.post<RepoNodeItem>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/desbloquear`,
  );
  return data;
}

export async function listRepoNodeVersions(
  nodeId: string,
): Promise<RepoNodeVersionList> {
  const { data } = await api.get<RepoNodeVersionList>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/versiones`,
  );
  return data;
}

export async function revertRepoNodeVersion(
  nodeId: string,
  versionId: string,
  payload: { majorVersion?: boolean; comment?: string },
): Promise<RepoNodeVersion> {
  const { data } = await api.post<RepoNodeVersion>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/versiones/${encodeURIComponent(versionId)}/revertir`,
    payload,
  );
  return data;
}

export async function deleteRepoNodeVersion(
  nodeId: string,
  versionId: string,
): Promise<void> {
  await api.delete(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/versiones/${encodeURIComponent(versionId)}`,
  );
}

export async function downloadRepoVersionFile(
  nodeId: string,
  versionId: string,
  fileName: string,
): Promise<void> {
  const response = await api.get<Blob>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/versiones/${encodeURIComponent(versionId)}/contenido`,
    { params: { attachment: true }, responseType: "blob" },
  );
  triggerBlobDownload(response.data, fileName);
}

export async function listRepoNodeRenditions(
  nodeId: string,
): Promise<RepoNodeRendition[]> {
  const { data } = await api.get<RepoNodeRendition[]>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/rendiciones`,
  );
  return data;
}

export async function createRepoNodeRendition(
  nodeId: string,
  renditionId: string,
): Promise<void> {
  await api.post(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/rendiciones`,
    { id: renditionId },
  );
}

export async function openRepoNodeRendition(
  nodeId: string,
  renditionId: string,
): Promise<void> {
  const response = await api.get<Blob>(
    `/repositorio/nodos/${encodeURIComponent(nodeId)}/rendiciones/${encodeURIComponent(renditionId)}/contenido`,
    { params: { attachment: false }, responseType: "blob" },
  );
  const url = URL.createObjectURL(response.data);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function createRepoDownloadZip(
  nodeIds: string[],
): Promise<RepoDownloadZipStatus> {
  const { data } = await api.post<RepoDownloadZipStatus>(
    "/repositorio/descargas-zip",
    { nodeIds },
  );
  return data;
}

export async function getRepoDownloadZipStatus(
  downloadId: string,
): Promise<RepoDownloadZipStatus> {
  const { data } = await api.get<RepoDownloadZipStatus>(
    `/repositorio/descargas-zip/${encodeURIComponent(downloadId)}`,
  );
  return data;
}

export async function downloadRepoZipFile(downloadId: string): Promise<void> {
  const response = await api.get<Blob>(
    `/repositorio/descargas-zip/${encodeURIComponent(downloadId)}/contenido`,
    { responseType: "blob" },
  );
  triggerBlobDownload(response.data, `repositorio-${downloadId.slice(0, 8)}.zip`);
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
