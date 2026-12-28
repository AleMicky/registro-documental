import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import type { SelectedSpaceFolder } from "../../types";

/** Permisos de la carpeta destino y, si no se puede cargar, el motivo. */
export function useBulkDestino(selectedFolder: SelectedSpaceFolder | null) {
  const folderPermissionsQuery = useAlfrescoFolderPermissions(
    selectedFolder?.folderId ?? null,
    selectedFolder?.siteId ?? null,
  );
  const { data, isFetching, isError } = folderPermissionsQuery;

  let destinoReason: string | null = null;
  if (!selectedFolder) {
    destinoReason = "Seleccione una carpeta destino en Alfresco";
  } else if (isFetching) {
    destinoReason = "Verificando permisos de carpeta...";
  } else if (isError) {
    destinoReason = "No se pudieron verificar los permisos de la carpeta";
  } else if (!data?.canUpload) {
    destinoReason =
      data?.reason || "Sin permiso de carga en la carpeta seleccionada";
  }

  return { folderPermissionsQuery, destinoReason };
}
