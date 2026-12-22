import { useQuery } from "@tanstack/react-query";
import {
  listEstadosDocumentales,
  listNivelesConfidencialidad,
} from "../services/estados-confidencialidad.service";

export const estadosConfidencialidadKeys = {
  estados: (soloActivos = true) =>
    ["catalogos", "estados-documentales", soloActivos] as const,
  niveles: (soloActivos = true) =>
    ["catalogos", "niveles-confidencialidad", soloActivos] as const,
};

export function useEstadosDocumentalesQuery(
  soloActivos = true,
  enabled = true,
) {
  return useQuery({
    queryKey: estadosConfidencialidadKeys.estados(soloActivos),
    queryFn: () => listEstadosDocumentales(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}

export function useNivelesConfidencialidadQuery(
  soloActivos = true,
  enabled = true,
) {
  return useQuery({
    queryKey: estadosConfidencialidadKeys.niveles(soloActivos),
    queryFn: () => listNivelesConfidencialidad(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}
