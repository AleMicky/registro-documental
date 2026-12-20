import { useQuery } from "@tanstack/react-query";
import { listAutoridades } from "../services/autoridades.service";
import { repositorioKeys } from "./repositorio.keys";

export function useAutoridadesQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.autoridades,
    queryFn: listAutoridades,
    enabled,
    staleTime: 60_000,
  });
}
