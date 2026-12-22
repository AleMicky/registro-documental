import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listAlfrescoAuditApps,
  listAlfrescoAuditEntries,
  updateAlfrescoAuditApp,
} from "../services/auditoria-alfresco.service";
import { repositorioKeys } from "./repositorio.keys";

export function useAlfrescoAuditAppsQuery(enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.auditApps,
    queryFn: listAlfrescoAuditApps,
    enabled,
  });
}

export function useUpdateAlfrescoAuditAppMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ appId, isEnabled }: { appId: string; isEnabled: boolean }) =>
      updateAlfrescoAuditApp(appId, isEnabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: repositorioKeys.auditApps,
      });
    },
  });
}

export function useAlfrescoAuditEntriesQuery(
  appId: string | null,
  skipCount = 0,
  maxItems = 30,
) {
  return useQuery({
    queryKey: repositorioKeys.auditEntries(appId ?? "", skipCount, maxItems),
    queryFn: () => listAlfrescoAuditEntries(appId!, { skipCount, maxItems }),
    enabled: Boolean(appId),
  });
}
