export interface KeycloakHealthStatus {
  status: "up" | "down";
  url: string;
  realm: string;
  message: string;
}

export interface SeguridadAccesoResponse {
  user: {
    sub: string;
    username: string;
    email: string;
    name: string;
    roles: string[];
  };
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

export interface SeguridadRolDetalle extends SeguridadRol {
  users: SeguridadUsuario[];
}

export interface SeguridadGrupoDetalle extends SeguridadGrupo {
  members: SeguridadUsuario[];
  roles: SeguridadRol[];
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

export interface ImportAlfrescoUsersPayload {
  usernames?: string[];
  defaultPassword: string;
  temporaryPassword?: boolean;
  roles?: string[];
  syncGroups?: boolean;
  includeDisabled?: boolean;
}

export interface ImportAlfrescoUserItemResult {
  username: string;
  status: "imported" | "skipped" | "failed";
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
