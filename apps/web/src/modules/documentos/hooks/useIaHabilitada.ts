import { useQuery } from "@tanstack/react-query";
import { getEstadoIa } from "../services/sugerencias-ia.service";
import { documentosKeys } from "./documentos.keys";

/** Se enciende con `IA_HABILITADA=true` en el .env de la API. */
export function useIaHabilitada(): boolean {
  const { data } = useQuery({
    queryKey: documentosKeys.estadoIa,
    queryFn: getEstadoIa,
    staleTime: 5 * 60_000,
  });
  return data?.habilitada ?? false;
}
