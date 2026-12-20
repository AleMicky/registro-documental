import type { SeguridadRol } from "./roles.types";
import type { SeguridadUsuario } from "./usuarios.types";

export interface SeguridadGrupoResumen {
  id: string;
  name: string;
  path: string;
  alfrescoGroupId?: string;
}

export interface SeguridadGrupo extends SeguridadGrupoResumen {
  parentId?: string;
  subGroupCount: number;
  subGroups: SeguridadGrupo[];
  realmRoles: string[];
  alfrescoSynced?: boolean;
}

export interface SeguridadGrupoDetalle extends SeguridadGrupo {
  members: SeguridadUsuario[];
  roles: SeguridadRol[];
}

export interface ListGruposParams {
  search?: string;
}

export interface CreateGrupoPayload {
  name: string;
  parentId?: string;
  roles?: string[];
}

export interface UpdateGrupoPayload {
  name: string;
}
