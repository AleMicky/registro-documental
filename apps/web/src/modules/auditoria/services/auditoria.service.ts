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
