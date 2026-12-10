import { api } from "@/lib/api";

export type ExpedienteEstado =
  | "BORRADOR"
  | "EN_TRAMITE"
  | "ARCHIVADO"
  | "CERRADO";

export interface Expediente {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  estado: ExpedienteEstado;
  alfrescoFolderId: string | null;
  alfrescoPath: string | null;
  creadoPor: string;
  actualizadoPor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ListExpedientesParams {
  page?: number;
  limit?: number;
  search?: string;
  estado?: ExpedienteEstado;
}

export interface CreateExpedientePayload {
  codigo: string;
  titulo: string;
  descripcion?: string;
  estado?: ExpedienteEstado;
}

export interface UpdateExpedientePayload {
  titulo?: string;
  descripcion?: string;
  estado?: ExpedienteEstado;
}

export async function listExpedientes(
  params: ListExpedientesParams = {},
): Promise<PaginatedResponse<Expediente>> {
  const { data } = await api.get<PaginatedResponse<Expediente>>(
    "/expedientes",
    { params },
  );
  return data;
}

export async function createExpediente(
  payload: CreateExpedientePayload,
): Promise<Expediente> {
  const { data } = await api.post<Expediente>("/expedientes", payload);
  return data;
}

export async function updateExpediente(
  id: string,
  payload: UpdateExpedientePayload,
): Promise<Expediente> {
  const { data } = await api.patch<Expediente>(`/expedientes/${id}`, payload);
  return data;
}

export async function deleteExpediente(
  id: string,
  permanent = false,
): Promise<void> {
  await api.delete(`/expedientes/${id}`, { params: { permanent } });
}
