import { useQuery } from "@tanstack/react-query";
import { listMatrizCodificacion } from "../services/matriz-codificacion.service";

export const matrizCodificacionKeys = {
  all: ["catalogos", "matriz-codificacion"] as const,
  list: (soloActivos = false) =>
    ["catalogos", "matriz-codificacion", soloActivos] as const,
};

export function useMatrizCodificacionQuery(
  soloActivos = false,
  enabled = true,
) {
  return useQuery({
    queryKey: matrizCodificacionKeys.list(soloActivos),
    queryFn: () => listMatrizCodificacion(soloActivos),
    enabled,
    staleTime: 60_000,
  });
}
