import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "@/lib/api";
import {
  alfrescoSpaceKeys,
  getAlfrescoNode,
  useMyAlfrescoSpaces,
} from "@/modules/alfresco";
import type { DocumentosLocationState } from "@/modules/documentos/components/documentos-page/DocumentosPage.types";
import type { SelectedSpaceFolder } from "@/modules/documentos/types";
import {
  FOLDER_PARAM,
  toLinkedFolder,
} from "@/modules/documentos/utils/folder-navigation.utils";
import { useAuthStore, useDocumentosNavStore } from "@/store";

/**
 * Carpeta abierta en «Mis espacios». La URL manda (`?carpeta=<id>`), para poder
 * compartirla; sin ella se abre la última carpeta visitada.
 */
export function useCarpetaEnUrl(isEspaciosView: boolean) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const folderId = searchParams.get(FOLDER_PARAM);
  const username = useAuthStore((state) => state.user?.username ?? "");
  const rememberFolder = useDocumentosNavStore((state) => state.rememberFolder);
  const remembered = useDocumentosNavStore(
    (state) => state.lastFolderByUser[username],
  );
  const restored = (location.state as DocumentosLocationState | null)
    ?.restoreFolder;

  const known = folderId
    ? [restored, remembered].find((folder) => folder?.folderId === folderId)
    : (restored ?? remembered);

  // Enlace compartido: solo se conoce el id, la ruta se pide a Alfresco.
  const isLink = isEspaciosView && Boolean(folderId) && !known;
  const nodeQuery = useQuery({
    queryKey: [...alfrescoSpaceKeys.all, "node", folderId],
    queryFn: () => getAlfrescoNode(folderId!),
    enabled: isLink,
  });
  const sitesQuery = useMyAlfrescoSpaces();
  const isOpeningLink =
    isLink && (nodeQuery.isLoading || (!nodeQuery.isError && sitesQuery.isLoading));
  const linked =
    isLink && !isOpeningLink && nodeQuery.data
      ? toLinkedFolder(nodeQuery.data, sitesQuery.data ?? [])
      : null;
  const selectedFolder = known ?? linked;

  let linkError: string | null = null;
  if (isLink && nodeQuery.isError) {
    linkError = `No se pudo abrir la carpeta del enlace: ${getApiErrorMessage(nodeQuery.error)}`;
  } else if (isLink && !isOpeningLink && !linked) {
    linkError = "El enlace no corresponde a una carpeta de un sitio.";
  }

  // `linked` se recalcula en cada render; al recordarla pasa a ser `known`.
  useEffect(() => {
    if (username && selectedFolder && selectedFolder !== remembered) {
      rememberFolder(username, selectedFolder);
    }
  }, [rememberFolder, remembered, selectedFolder, username]);

  const setFolderId = useCallback(
    (
      id: string | null,
      options: { replace: boolean; state?: DocumentosLocationState | null },
    ) =>
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("view", "espacios");
        if (id) next.set(FOLDER_PARAM, id);
        else next.delete(FOLDER_PARAM);
        return next;
      }, options),
    [setSearchParams],
  );

  const openFolder = useCallback(
    (folder: SelectedSpaceFolder) =>
      setFolderId(folder.folderId, {
        replace: folder.folderId === folderId,
        state: { restoreFolder: folder },
      }),
    [folderId, setFolderId],
  );

  return {
    folderId,
    selectedFolder,
    openFolder,
    setFolderId,
    username,
    isOpeningLink,
    linkError,
  };
}
