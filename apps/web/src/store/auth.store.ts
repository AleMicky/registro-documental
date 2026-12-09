import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
}

interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

function buildUserFromEmail(email: string): AuthUser {
  const localPart = email.split("@")[0] ?? "usuario";
  const parts = localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase());

  const name = parts.length > 0 ? parts.join(" ") : "Usuario ENDE";
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  return {
    id: "local-dev-user",
    name,
    email,
    role: "Administrador",
    initials,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: async ({ email }) => {
        // Simulación local hasta integrar Keycloak / API
        await new Promise((resolve) => setTimeout(resolve, 400));
        set({
          user: buildUserFromEmail(email),
          isAuthenticated: true,
        });
      },
      logout: () => {
        set({
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: "registro-documental-auth",
    },
  ),
);
