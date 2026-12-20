import { api } from "@/lib/api";
import type {
  KeycloakHealthStatus,
  SeguridadAccesoResponse,
} from "../types/acceso.types";
import type { SeguridadUsuarioTwoFactorStatus } from "../types/usuarios.types";

export async function getMiAcceso(): Promise<SeguridadAccesoResponse> {
  const { data } = await api.get<SeguridadAccesoResponse>(
    "/seguridad/mi-acceso",
  );
  return data;
}

export async function getMiTwoFactorStatus(): Promise<SeguridadUsuarioTwoFactorStatus> {
  const { data } = await api.get<SeguridadUsuarioTwoFactorStatus>(
    "/seguridad/mi-2fa",
  );
  return data;
}

export async function getKeycloakHealth(): Promise<KeycloakHealthStatus> {
  const { data } = await api.get<KeycloakHealthStatus>("/seguridad/health");
  return data;
}
