import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  alfrescoSpaceKeys,
  getAlfrescoNode,
  listMyAlfrescoSpaces,
} from "@/modules/alfresco";
import type { DocumentosLocationState } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import { toContainingFolder } from "@/modules/documentos/utils/folder-navigation.utils";

/** Abre en Documentos la carpeta que contiene un archivo. */
export function useAbrirCarpeta() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const abrir = useMutation({
    mutationFn: async (nodeId: string) => {
      // La ubicación se pide al momento: el archivo pudo moverse en Alfresco.
      const [archivo, sitios] = await Promise.all([
        getAlfrescoNode(nodeId),
        queryClient.fetchQuery({
          queryKey: alfrescoSpaceKeys.mySpaces(),
          queryFn: listMyAlfrescoSpaces,
          staleTime: 60_000,
        }),
      ]);
      return toContainingFolder(archivo, sitios);
    },
    onSuccess: (carpeta) => {
      if (!carpeta) {
        toast.error("El archivo no está dentro de un sitio.");
        return;
      }
      const state: DocumentosLocationState = { restoreFolder: carpeta };
      navigate("/documentos?view=espacios", { state });
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  return {
    abrirCarpeta: abrir.mutate,
    /** Archivo cuya carpeta se está abriendo. */
    abriendoId: abrir.isPending ? abrir.variables : null,
  };
}
