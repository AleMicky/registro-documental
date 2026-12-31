import { useMemo } from "react";
import { textoDeNodo, useAlfrescoSubfolders } from "@/modules/alfresco";
import type { SubcarpetaItem } from "../types";

/** Carpetas que contiene directamente la carpeta abierta. */
export function useSubcarpetas(folderId: string | null) {
  const subfoldersQuery = useAlfrescoSubfolders(folderId, true);
  const nodos = subfoldersQuery.data?.items;
  const subfolders = useMemo<SubcarpetaItem[]>(
    () =>
      (nodos ?? []).map((nodo) => ({
        folderId: nodo.id,
        folderName: nodo.name,
        description: textoDeNodo(nodo, "cm:description"),
        modifiedAt: nodo.modifiedAt,
        modifiedBy: nodo.modifiedByUser?.displayName,
      })),
    [nodos],
  );

  return { subfolders, subfoldersQuery };
}
