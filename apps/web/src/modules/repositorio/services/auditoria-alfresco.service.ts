import { api } from "@/lib/api";
import type {
  RepoAuditApp,
  RepoAuditEntryList,
} from "../types/auditoria-alfresco.types";

export async function listAlfrescoAuditApps(): Promise<RepoAuditApp[]> {
  const { data } = await api.get<RepoAuditApp[]>(
    "/repositorio/auditoria-alfresco/aplicaciones",
  );
  return data;
}

export async function updateAlfrescoAuditApp(
  appId: string,
  isEnabled: boolean,
): Promise<RepoAuditApp> {
  const { data } = await api.patch<RepoAuditApp>(
    `/repositorio/auditoria-alfresco/aplicaciones/${encodeURIComponent(appId)}`,
    { isEnabled },
  );
  return data;
}

export async function listAlfrescoAuditEntries(
  appId: string,
  params?: { skipCount?: number; maxItems?: number; where?: string },
): Promise<RepoAuditEntryList> {
  const { data } = await api.get<RepoAuditEntryList>(
    `/repositorio/auditoria-alfresco/aplicaciones/${encodeURIComponent(appId)}/entradas`,
    { params },
  );
  return data;
}
