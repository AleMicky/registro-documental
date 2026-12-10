import { useQuery } from "@tanstack/react-query";
import { checkAlfrescoHealth } from "../services/alfresco.service";

export function useAlfrescoHealth() {
  return useQuery({
    queryKey: ["alfresco", "health"],
    queryFn: checkAlfrescoHealth,
    retry: false,
    staleTime: 30_000,
  });
}
