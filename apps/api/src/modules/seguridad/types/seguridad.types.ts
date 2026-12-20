import type { AuthenticatedUser } from '../../auth';

export interface SeguridadAccesoResponse {
  user: AuthenticatedUser;
  canManageSecurity: boolean;
  requiredAdminRoles: string[];
}

export interface SeguridadRol {
  id: string;
  name: string;
  description: string;
  composite: boolean;
  isSystem: boolean;
  isProtected: boolean;
}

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

export interface SeguridadRolDetalle extends SeguridadRol {
  users: SeguridadUsuario[];
}

export interface SeguridadGrupoDetalle extends SeguridadGrupo {
  members: SeguridadUsuario[];
  roles: SeguridadRol[];
}

export interface AlfrescoUsuarioImportable {
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  enabled: boolean;
  existsInKeycloak: boolean;
  keycloakUserId: string | null;
  isSystem: boolean;
}

export interface AlfrescoUsuariosPreviewResponse {
  summary: {
    totalAlfresco: number;
    pendingImport: number;
    alreadyInKeycloak: number;
    systemExcluded: number;
  };
  users: AlfrescoUsuarioImportable[];
}

export interface ImportAlfrescoUserItemResult {
  username: string;
  status: 'imported' | 'skipped' | 'failed';
  keycloakUserId?: string;
  groupsAssigned?: string[];
  reason?: string;
}

export interface ImportAlfrescoUsersResult {
  totalEvaluated: number;
  importedCount: number;
  skippedCount: number;
  failedCount: number;
  groupsCreatedCount: number;
  items: ImportAlfrescoUserItemResult[];
}
