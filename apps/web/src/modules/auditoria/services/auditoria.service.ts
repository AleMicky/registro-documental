import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination.types";

export interface AuditoriaLogItem {
  id: string;
  usuario: string;
  accion: string;
  recursoTipo: string;
  recursoId: string | null;
  recursoNombre: string | null;
  detalle: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

export interface ListAuditoriaParams {
  page?: number;
  limit?: number;
  usuario?: string;
  accion?: string;
  recursoTipo?: string;
  desde?: string;
  hasta?: string;
}

export async function listAuditoria(
  params: ListAuditoriaParams = {},
): Promise<PaginatedResponse<AuditoriaLogItem>> {
  const { data } = await api.get<PaginatedResponse<AuditoriaLogItem>>(
    "/auditoria",
    { params },
  );
  return data;
}

export async function exportAuditoriaCsv(
  params: Omit<ListAuditoriaParams, "page" | "limit"> = {},
): Promise<void> {
  const response = await api.get<Blob>("/auditoria/exportar", {
    params,
    responseType: "blob",
  });

  const dateStamp = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `auditoria-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}
