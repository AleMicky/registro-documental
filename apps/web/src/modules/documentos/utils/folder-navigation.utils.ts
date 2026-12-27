import type {
  SelectedSpaceFolder,
  SpaceFolderCrumb,
} from "@/modules/documentos/types";

export const DOCUMENT_LIBRARY_LABEL = "Biblioteca de documentos";

/** Carpeta hija de la seleccionada, conservando la ruta recorrida. */
export function toChildFolder(
  parent: SelectedSpaceFolder,
  child: SpaceFolderCrumb,
): SelectedSpaceFolder {
  const isRoot = parent.folderId === parent.rootFolderId;
  const parentPath = isRoot ? parent.siteTitle : parent.displayPath;

  return {
    ...parent,
    ...child,
    ancestors: isRoot
      ? []
      : [
          ...(parent.ancestors ?? []),
          { folderId: parent.folderId, folderName: parent.folderName },
        ],
    displayPath: `${parentPath} / ${child.folderName}`,
  };
}

/** Carpeta superior en la posición `index` de la ruta. */
export function toAncestorFolder(
  folder: SelectedSpaceFolder,
  index: number,
): SelectedSpaceFolder {
  const ancestors = folder.ancestors ?? [];
  const path = ancestors.slice(0, index + 1);

  return {
    ...folder,
    ...ancestors[index],
    ancestors: ancestors.slice(0, index),
    displayPath: [folder.siteTitle, ...path.map((c) => c.folderName)].join(
      " / ",
    ),
  };
}

/** Raíz (biblioteca de documentos) del sitio de la carpeta seleccionada. */
export function toRootFolder(
  folder: SelectedSpaceFolder,
): SelectedSpaceFolder | null {
  if (!folder.rootFolderId) return null;

  return {
    ...folder,
    folderId: folder.rootFolderId,
    folderName: DOCUMENT_LIBRARY_LABEL,
    ancestors: [],
    displayPath: `${folder.siteTitle} / ${DOCUMENT_LIBRARY_LABEL}`,
  };
}
