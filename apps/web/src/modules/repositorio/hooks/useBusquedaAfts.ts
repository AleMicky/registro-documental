import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createSharedLink,
  deleteSharedLink,
  listSharedLinks,
  searchRepoAfts,
} from "../services/busqueda.service";
import { repositorioKeys } from "./repositorio.keys";

export function useBusquedaAftsQuery(
  params: {
    query: string;
    nodeType?: string;
    aspect?: string;
    siteId?: string;
    skipCount?: number;
    maxItems?: number;
  } | null,
) {
  const serialized = params ? JSON.stringify(params) : "";
  return useQuery({
    queryKey: repositorioKeys.busquedaAfts(
      serialized,
      params?.skipCount ?? 0,
      params?.maxItems ?? 25,
    ),
    queryFn: () => searchRepoAfts(params!),
    // Sin esto, cada página o filtro vacía la lista y parece una recarga.
    placeholderData: keepPreviousData,
    enabled: Boolean(params?.query.trim()),
  });
}

export function useSharedLinksQuery(skipCount = 0, maxItems = 50, enabled = true) {
  return useQuery({
    queryKey: repositorioKeys.enlacesCompartidos(skipCount, maxItems),
    queryFn: () => listSharedLinks({ skipCount, maxItems }),
    enabled,
  });
}

export function useCreateSharedLinkMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { nodeId: string; expiresAt?: string }) =>
      createSharedLink(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "enlaces-compartidos"],
      });
    },
  });
}

export function useDeleteSharedLinkMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sharedId: string) => deleteSharedLink(sharedId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "enlaces-compartidos"],
      });
    },
  });
}
