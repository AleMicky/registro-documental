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

export interface ReconciliacionUserIssue {
  keycloakUserId: string;
  username: string;
  fullName: string;
  email: string;
  keycloakEnabled: boolean;
  alfrescoEnabled: boolean | null;
  issueType: "missing_in_alfresco" | "status_mismatch" | "data_mismatch";
}

export interface ReconciliacionGroupIssue {
  keycloakGroupId: string;
  name: string;
  path: string;
  alfrescoGroupId: string;
  parentAlfrescoGroupId?: string;
  issueType: "missing_in_alfresco" | "name_mismatch";
}

export interface ReconciliacionMembershipIssue {
  alfrescoGroupId: string;
  groupName: string;
  username: string;
  issueType: "missing_member" | "extra_member";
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
    usersDataMismatch: number;
    groupsNameMismatch: number;
    membershipMismatches: number;
    isInSync: boolean;
  };
  userIssues: ReconciliacionUserIssue[];
  groupIssues: ReconciliacionGroupIssue[];
  membershipIssues: ReconciliacionMembershipIssue[];
}

export interface ReconciliacionItemResult {
  kind: "user" | "group" | "membership";
  identifier: string;
  status: "repaired" | "failed";
  detail?: string;
}

export interface ReconciliacionEjecutarResult {
  repairedUsers: number;
  repairedGroups: number;
  repairedMemberships: number;
  failedCount: number;
  items: ReconciliacionItemResult[];
}
