import type { SeguridadUsuario } from "./usuarios.types";

export interface SeguridadRol {
  id: string;
  name: string;
  description: string;
  composite: boolean;
  isSystem: boolean;
  isProtected: boolean;
}

export interface SeguridadRolDetalle extends SeguridadRol {
  users: SeguridadUsuario[];
}

export interface ListRolesParams {
  search?: string;
  includeSystem?: boolean;
}

export interface CreateRolPayload {
  name: string;
  description?: string;
}

export interface UpdateRolPayload {
  description?: string;
}
