import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination.types";
import type {
  CreateExpedientePayload,
  Expediente,
  ListExpedientesParams,
  UpdateExpedientePayload,
} from "../types/expediente.types";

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
