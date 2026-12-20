import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelMyTwoFactorSetup,
  getMyProfile,
  removeMyTwoFactorCredential,
  requestMyTwoFactorSetup,
} from "../services/perfil.service";

export const PERFIL_KEYS = {
  me: ["perfil", "me"] as const,
};

export function useMyProfileQuery() {
  return useQuery({
    queryKey: PERFIL_KEYS.me,
    queryFn: getMyProfile,
    staleTime: 30_000,
  });
}

export function useRequestMyTwoFactorSetupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestMyTwoFactorSetup,
    onSuccess: (data) => {
      queryClient.setQueryData(PERFIL_KEYS.me, data);
    },
  });
}

export function useCancelMyTwoFactorSetupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelMyTwoFactorSetup,
    onSuccess: (data) => {
      queryClient.setQueryData(PERFIL_KEYS.me, data);
    },
  });
}

export function useRemoveMyTwoFactorCredentialMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentialId: string) =>
      removeMyTwoFactorCredential(credentialId),
    onSuccess: (data) => {
      queryClient.setQueryData(PERFIL_KEYS.me, data);
    },
  });
}
