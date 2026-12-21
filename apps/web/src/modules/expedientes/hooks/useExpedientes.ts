import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  createExpediente,
  deleteExpediente,
  listExpedientes,
  updateExpediente,
} from "../services/expedientes.service";
import type {
  ListExpedientesParams,
  UpdateExpedientePayload,
} from "../types/expediente.types";

export const EXPEDIENTES_QUERY_KEY = ["expedientes"] as const;

export function useExpedientesQuery(params: ListExpedientesParams) {
  return useQuery({
    queryKey: [...EXPEDIENTES_QUERY_KEY, params],
    queryFn: () => listExpedientes(params),
  });
}

export function useExpedientesSelectorQuery(enabled = true) {
  return useQuery({
    queryKey: [...EXPEDIENTES_QUERY_KEY, "selector"],
    queryFn: () => listExpedientes({ page: 1, limit: 100 }),
    staleTime: 60_000,
    enabled,
  });
}

export function useCreateExpedienteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createExpediente,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: EXPEDIENTES_QUERY_KEY });
      await queryClient.invalidateQueries({
        queryKey: ["catalogos", "correlativos"],
      });
      toast.success(
        "Expediente creado",
        "La carpeta se sincronizó en Alfresco.",
      );
    },
  });
}

export function useUpdateExpedienteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateExpedientePayload;
    }) => updateExpediente(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: EXPEDIENTES_QUERY_KEY });
      toast.success("Expediente actualizado");
    },
  });
}

export function useDeleteExpedienteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteExpediente(id, false),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: EXPEDIENTES_QUERY_KEY });
      toast.success(
        "Expediente eliminado",
        "La carpeta se movió a la papelera de Alfresco.",
      );
    },
  });
}
