import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  alfrescoSpaceKeys,
  getAlfrescoNode,
  useMyAlfrescoSpaces,
} from "@/modules/alfresco";
import { toContainingFolder } from "../utils/folder-navigation.utils";

/** Carpeta donde está un archivo ahora mismo; null si aún no se conoce. */
export function useCarpetaDeArchivo(nodeId: string) {
  const nodoQuery = useQuery({
    queryKey: [...alfrescoSpaceKeys.all, "node", nodeId],
    queryFn: () => getAlfrescoNode(nodeId),
    // Pudo moverse en Alfresco desde la última consulta.
    staleTime: 0,
  });
  const sitios = useMyAlfrescoSpaces().data;

  return useMemo(
    () =>
      nodoQuery.data && sitios
        ? toContainingFolder(nodoQuery.data, sitios)
        : null,
    [nodoQuery.data, sitios],
  );
}
