import { api } from "@/lib/api";
import type { MyProfileResponse } from "../types/perfil.types";

export async function getMyProfile(): Promise<MyProfileResponse> {
  const { data } = await api.get<MyProfileResponse>("/auth/perfil");
  return data;
}

export async function requestMyTwoFactorSetup(): Promise<MyProfileResponse> {
  const { data } = await api.post<MyProfileResponse>("/auth/mi-2fa/solicitar");
  return data;
}

export async function cancelMyTwoFactorSetup(): Promise<MyProfileResponse> {
  const { data } = await api.delete<MyProfileResponse>(
    "/auth/mi-2fa/solicitar",
  );
  return data;
}

export async function removeMyTwoFactorCredential(
  credentialId: string,
): Promise<MyProfileResponse> {
  const { data } = await api.delete<MyProfileResponse>(
    `/auth/mi-2fa/credenciales/${encodeURIComponent(credentialId)}`,
  );
  return data;
}
