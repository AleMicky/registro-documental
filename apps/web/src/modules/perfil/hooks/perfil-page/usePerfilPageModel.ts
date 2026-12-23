import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store";
import {
  useCancelMyTwoFactorSetupMutation,
  useMyProfileQuery,
  useRemoveMyTwoFactorCredentialMutation,
  useRequestMyTwoFactorSetupMutation,
} from "@/modules/perfil/hooks/usePerfil";
import type { MyTwoFactorCredential } from "@/modules/perfil/types/perfil.types";

export function usePerfilPageModel() {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [removingCredential, setRemovingCredential] =
    useState<MyTwoFactorCredential | null>(null);
  const profileQuery = useMyProfileQuery();
  const requestSetupMutation = useRequestMyTwoFactorSetupMutation();
  const cancelSetupMutation = useCancelMyTwoFactorSetupMutation();
  const removeCredentialMutation = useRemoveMyTwoFactorCredentialMutation();
  const profile = profileQuery.data;
  const twoFactor = profile?.twoFactor;
  const isBusy =
    requestSetupMutation.isPending ||
    cancelSetupMutation.isPending ||
    removeCredentialMutation.isPending;
  const displayName =
    profile?.user.name ||
    authUser?.name ||
    authUser?.username ||
    "Usuario ENDE";
  const displayUsername = profile?.user.username || authUser?.username || "—";
  const displayEmail = profile?.user.email || authUser?.email || "—";
  const displayRoles = profile?.user.roles ?? authUser?.roles ?? [];
  const handleLogout = () => {
    void logout().then(() => {
      navigate("/login", { replace: true });
    });
  };
  const handleToggleSetupRequired = () => {
    if (!twoFactor) return;
    setActionError(null);
    setActionSuccess(null);

    if (twoFactor.setupRequired) {
      cancelSetupMutation.mutate(undefined, {
        onSuccess: () => {
          setActionSuccess(
            "Se canceló la exigencia pendiente de configurar 2FA.",
          );
        },
        onError: (error) => setActionError(getApiErrorMessage(error)),
      });
    } else {
      requestSetupMutation.mutate(undefined, {
        onSuccess: () => {
          setActionSuccess(
            "Se marcó tu cuenta para configurar 2FA. Abre Keycloak Account para escanear el código QR.",
          );
        },
        onError: (error) => setActionError(getApiErrorMessage(error)),
      });
    }
  };
  const handleConfirmRemoveCredential = () => {
    if (!removingCredential) return;
    setActionError(null);
    setActionSuccess(null);

    removeCredentialMutation.mutate(removingCredential.id, {
      onSuccess: () => {
        const label = removingCredential.label;
        setRemovingCredential(null);
        setActionSuccess(`Se eliminó el dispositivo «${label}» de tu cuenta.`);
      },
      onError: (error) => {
        setRemovingCredential(null);
        setActionError(getApiErrorMessage(error));
      },
    });
  };

  return {
    authUser,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    removingCredential,
    setRemovingCredential,
    profileQuery,
    requestSetupMutation,
    cancelSetupMutation,
    removeCredentialMutation,
    profile,
    twoFactor,
    isBusy,
    displayName,
    displayUsername,
    displayEmail,
    displayRoles,
    handleLogout,
    handleToggleSetupRequired,
    handleConfirmRemoveCredential,
  };
}
