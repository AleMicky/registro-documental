import type { KeycloakTokenParsed } from "keycloak-js";
import { create } from "zustand";
import {
  initKeycloak,
  isKeycloakConfigured,
  keycloak,
} from "@/lib/keycloak";

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  roles: string[];
  initials: string;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  authError: string | null;
  initAuth: () => Promise<void>;
  loginWithKeycloak: (redirectPath?: string) => Promise<void>;
  logout: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "EN";
}

function parseUserFromToken(token?: KeycloakTokenParsed): AuthUser | null {
  if (!token) return null;

  const username =
    (typeof token.preferred_username === "string" && token.preferred_username) ||
    "usuario";
  const name =
    (typeof token.name === "string" && token.name) ||
    [token.given_name, token.family_name]
      .filter((value): value is string => typeof value === "string" && Boolean(value))
      .join(" ") ||
    username;
  const email = (typeof token.email === "string" && token.email) || "";
  const realmRoles = token.realm_access?.roles ?? [];

  return {
    id: token.sub ?? username,
    username,
    name,
    email,
    roles: realmRoles,
    initials: getInitials(name),
  };
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  authError: null,

  initAuth: async () => {
    if (!isKeycloakConfigured()) {
      set({
        isInitialized: true,
        isAuthenticated: false,
        user: null,
        authError:
          "Falta configurar VITE_KEYCLOAK_URL, VITE_KEYCLOAK_REALM o VITE_KEYCLOAK_CLIENT_ID en apps/web/.env.",
      });
      return;
    }

    try {
      const authenticated = await initKeycloak();

      keycloak.onTokenExpired = () => {
        void keycloak.updateToken(30).catch(() => {
          set({ user: null, isAuthenticated: false });
        });
      };

      keycloak.onAuthLogout = () => {
        set({ user: null, isAuthenticated: false });
      };

      set({
        isInitialized: true,
        isAuthenticated: authenticated,
        user: authenticated ? parseUserFromToken(keycloak.tokenParsed) : null,
        authError: null,
      });
    } catch {
      set({
        isInitialized: true,
        isAuthenticated: false,
        user: null,
        authError:
          "No se pudo conectar con el servidor de autenticación (Keycloak). Verifique la configuración del cliente y CORS/Web Origins.",
      });
    }
  },

  loginWithKeycloak: async (redirectPath = "/") => {
    if (!isKeycloakConfigured()) {
      set({
        authError:
          "Keycloak no está configurado en apps/web/.env.",
      });
      return;
    }

    const redirectUri = `${window.location.origin}${redirectPath}`;
    await keycloak.login({ redirectUri });
  },

  logout: async () => {
    set({ user: null, isAuthenticated: false });

    if (keycloak.authenticated) {
      await keycloak.logout({
        redirectUri: `${window.location.origin}/login`,
      });
    }
  },
}));
