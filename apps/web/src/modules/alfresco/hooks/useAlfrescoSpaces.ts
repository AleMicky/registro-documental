import { useQuery } from "@tanstack/react-query";
import {
  checkAlfrescoFolderPermissions,
  listAlfrescoSubfolders,
  listMyAlfrescoSpaces,
} from "../services/alfresco.service";

export const alfrescoSpaceKeys = {
  all: ["alfresco", "spaces"] as const,
  mySpaces: () => [...alfrescoSpaceKeys.all, "my-spaces"] as const,
  subfolders: (folderId: string) =>
    [...alfrescoSpaceKeys.all, "subfolders", folderId] as const,
  folderPermissions: (folderId: string, siteId?: string | null) =>
    [...alfrescoSpaceKeys.all, "permissions", folderId, siteId ?? ""] as const,
};

export function useMyAlfrescoSpaces() {
  return useQuery({
    queryKey: alfrescoSpaceKeys.mySpaces(),
    queryFn: listMyAlfrescoSpaces,
    staleTime: 60_000,
  });
}

export function useAlfrescoSubfolders(
  folderId: string | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: alfrescoSpaceKeys.subfolders(folderId ?? ""),
    queryFn: () => listAlfrescoSubfolders(folderId!),
    enabled: Boolean(folderId) && enabled,
    staleTime: 60_000,
  });
}

export function useAlfrescoFolderPermissions(
  folderId: string | null,
  siteId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: alfrescoSpaceKeys.folderPermissions(folderId ?? "", siteId),
    queryFn: () => checkAlfrescoFolderPermissions(folderId!, siteId),
    enabled: Boolean(folderId) && enabled,
    staleTime: 30_000,
  });
}
