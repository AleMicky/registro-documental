import { useQuery } from "@tanstack/react-query";
import { documentosKeys } from "@/modules/documentos/hooks/documentos.keys";
import { fetchNodeThumbnail } from "@/modules/documentos/services/miniaturas.service";

export function useMiniaturaQuery(
  nodeId: string,
  version: string | null | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: documentosKeys.miniatura(nodeId, version ?? ""),
    queryFn: () => fetchNodeThumbnail(nodeId),
    enabled,
    staleTime: Infinity,
    // Alfresco la genera en segundo plano la primera vez.
    retry: 3,
    retryDelay: (attempt) => 2000 * (attempt + 1),
  });
}
