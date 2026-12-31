import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  alfrescoSpaceKeys,
  getAlfrescoNode,
  listMyAlfrescoSpaces,
} from "@/modules/alfresco";
import type { DocumentosLocationState } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import {
  toContainingFolder,
  toFolderUrl,
} from "@/modules/documentos/utils/folder-navigation.utils";

/** Abre en Documentos la carpeta que contiene un archivo. */
export function useAbrirCarpeta() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { mutate, isPending, variables } = useMutation({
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
  });

  // Callbacks por llamada: solo responde la última y ninguna si ya se salió.
  const abrirCarpeta = useCallback(
    (nodeId: string) =>
      mutate(nodeId, {
        onSuccess: (carpeta) => {
          if (!carpeta) {
            toast.error("El archivo no está dentro de un sitio.");
            return;
          }
          const state: DocumentosLocationState = { restoreFolder: carpeta };
          navigate(toFolderUrl(carpeta.folderId), { state });
        },
        onError: (error) =>
          toast.error("No se pudo abrir la carpeta", getApiErrorMessage(error)),
      }),
    [mutate, navigate],
  );

  return {
    abrirCarpeta,
    /** Archivo cuya carpeta se está abriendo. */
    abriendoId: isPending ? variables : null,
  };
}
