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

export interface ReconciliacionUserIssue {
  keycloakUserId: string;
  username: string;
  fullName: string;
  email: string;
  keycloakEnabled: boolean;
  alfrescoEnabled: boolean | null;
  issueType: 'missing_in_alfresco' | 'status_mismatch';
}

export interface ReconciliacionGroupIssue {
  keycloakGroupId: string;
  name: string;
  path: string;
  alfrescoGroupId: string;
  parentAlfrescoGroupId?: string;
  issueType: 'missing_in_alfresco';
}

export interface ReconciliacionPreviewResponse {
  summary: {
    keycloakUsers: number;
    alfrescoUsers: number;
    keycloakGroups: number;
    alfrescoGroups: number;
    usersMissingInAlfresco: number;
    usersStatusMismatch: number;
    groupsMissingInAlfresco: number;
    isInSync: boolean;
  };
  userIssues: ReconciliacionUserIssue[];
  groupIssues: ReconciliacionGroupIssue[];
}

export interface ReconciliacionItemResult {
  kind: 'user' | 'group' | 'membership';
  identifier: string;
  status: 'repaired' | 'failed';
  detail?: string;
}

export interface ReconciliacionEjecutarResult {
  repairedUsers: number;
  repairedGroups: number;
  repairedMemberships: number;
  failedCount: number;
  items: ReconciliacionItemResult[];
}
