import { useQuery } from "@tanstack/react-query";
import {
  getKeycloakHealth,
  getMiAcceso,
  getMiTwoFactorStatus,
} from "../services/acceso.service";
import { SEGURIDAD_KEYS } from "./seguridad.keys";

export function useMiAccesoQuery() {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.miAcceso,
    queryFn: getMiAcceso,
    staleTime: 60_000,
  });
}

/** Usuarios y grupos federados desde AD: la interfaz no permite modificarlos. */
export function useGestionadoEnAd() {
  return useMiAccesoQuery().data?.usuariosGestionadosEnAd ?? false;
}

export function useMiTwoFactorQuery() {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.miTwoFactor,
    queryFn: getMiTwoFactorStatus,
    staleTime: 60_000,
    retry: false,
  });
}

export function useKeycloakHealthQuery(enabled = true) {
  return useQuery({
    queryKey: SEGURIDAD_KEYS.health,
    queryFn: getKeycloakHealth,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}
