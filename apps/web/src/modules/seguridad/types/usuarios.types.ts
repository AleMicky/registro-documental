import type { SeguridadGrupoResumen } from "./grupos.types";
import type { SeguridadRol } from "./roles.types";

export interface SeguridadUsuario {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  enabled: boolean;
  createdAt: string | null;
  requiredActions: string[];
  alfrescoSynced?: boolean;
}

export interface SeguridadUsuarioDetalle extends SeguridadUsuario {
  roles: SeguridadRol[];
  effectiveRoles: SeguridadRol[];
  groups: SeguridadGrupoResumen[];
  alfrescoSynced?: boolean;
}

export interface SeguridadUsuarioTwoFactorCredential {
  id: string;
  label: string;
  createdAt: string | null;
}

export interface SeguridadUsuarioTwoFactorStatus {
  userId: string;
  username: string;
  enabled: boolean;
  setupRequired: boolean;
  credentials: SeguridadUsuarioTwoFactorCredential[];
  accountConsoleUrl: string;
  adminApiAvailable: boolean;
}

export interface ResetUsuarioTwoFactorResult {
  removedCount: number;
  status: SeguridadUsuarioTwoFactorStatus;
}

export interface ListUsuariosParams {
  page?: number;
  limit?: number;
  search?: string;
  enabled?: boolean;
}

export interface CreateUsuarioPayload {
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  password: string;
  temporaryPassword?: boolean;
  enabled?: boolean;
  roles?: string[];
  groupIds?: string[];
  syncAlfresco?: boolean;
}

export interface UpdateUsuarioPayload {
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
}

export interface ResetPasswordPayload {
  password: string;
  temporary?: boolean;
}
