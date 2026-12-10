import { api } from "@/lib/api";
import type { AlfrescoHealthStatus } from "../types/alfresco.types";

export async function checkAlfrescoHealth(): Promise<AlfrescoHealthStatus> {
  const { data } = await api.get<AlfrescoHealthStatus>("/alfresco/health");
  return data;
}
