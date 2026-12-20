import axios from "axios";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, getApiErrorMessage, registerApiAuthHandlers } from "@/lib/api";

export type AuthLoginErrorCode =
  | "TOTP_REQUIRED"
  | "TOTP_SETUP_REQUIRED"
  | "ACCOUNT_SETUP_REQUIRED"
  | "INVALID_TOTP_OR_CREDENTIALS";

export interface ParsedAuthLoginError {
  code?: AuthLoginErrorCode;
  message: string;
  accountSetupUrl?: string;
}

export function parseAuthLoginError(error: unknown): ParsedAuthLoginError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          code?: AuthLoginErrorCode;
          message?: string | string[];
          accountSetupUrl?: string;
        }
      | undefined;

    return {
      code: data?.code,
      accountSetupUrl: data?.accountSetupUrl,
      message: getApiErrorMessage(error),
    };
  }

  return {
    message: getApiErrorMessage(error),
  };
}

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  roles: string[];
  initials: string;
}

interface ApiAuthUser {
  sub: string;
  username: string;
  email: string;
  name: string;
  roles: string[];
}

interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  user: ApiAuthUser;
}

export interface LoginCredentials {
  username: string;
  password: string;
  totp?: string;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  refreshSession: () => Promise<string | null>;
  logout: () => Promise<void>;
  clearSession: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "EN";
}

function mapApiUser(apiUser: ApiAuthUser): AuthUser {
  const displayName = apiUser.name || apiUser.username || "Usuario ENDE";
  return {
    id: apiUser.sub || apiUser.username,
    username: apiUser.username,
    name: displayName,
    email: apiUser.email,
    roles: apiUser.roles ?? [],
    initials: getInitials(displayName),
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: async (credentials) => {
        const payload: LoginCredentials = {
          username: credentials.username,
          password: credentials.password,
          ...(credentials.totp?.trim() ? { totp: credentials.totp.trim() } : {}),
        };

        const { data } = await api.post<AuthSessionResponse>(
          "/auth/login",
          payload,
        );

        set({
          user: mapApiUser(data.user),
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          isAuthenticated: true,
        });
      },

      refreshSession: async () => {
        const currentRefreshToken = get().refreshToken;
        if (!currentRefreshToken) {
          return null;
        }

        try {
          const { data } = await api.post<AuthSessionResponse>(
            "/auth/refresh",
            { refreshToken: currentRefreshToken },
          );

          set({
            user: mapApiUser(data.user),
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
          });

          return data.accessToken;
        } catch {
          return null;
        }
      },

      logout: async () => {
        const currentRefreshToken = get().refreshToken;
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });

        if (currentRefreshToken) {
          await api
            .post("/auth/logout", { refreshToken: currentRefreshToken })
            .catch(() => {});
        }
      },

      clearSession: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: "registro-documental-auth",
    },
  ),
);

registerApiAuthHandlers({
  getAccessToken: () => useAuthStore.getState().accessToken,
  refreshSession: () => useAuthStore.getState().refreshSession(),
  clearSession: () => useAuthStore.getState().clearSession(),
});
