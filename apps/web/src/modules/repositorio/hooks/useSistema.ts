import { useQuery } from "@tanstack/react-query";
import { getSistemaEstado } from "../services/sistema.service";
import { repositorioKeys } from "./repositorio.keys";

export function useSistemaEstadoQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.sistemaEstado,
    queryFn: getSistemaEstado,
    enabled,
    staleTime: 30_000,
  });
}
