export interface KeycloakHealthStatus {
  status: 'up' | 'down';
  url: string;
  realm: string;
  message: string;
}

export interface KeycloakUserRepresentation {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  emailVerified?: boolean;
  enabled: boolean;
  createdTimestamp?: number;
  requiredActions?: string[];
  attributes?: Record<string, string[]>;
}

export interface KeycloakCredentialRepresentation {
  id: string;
  type: string;
  userLabel?: string;
  createdDate?: number;
}

export interface KeycloakRoleRepresentation {
  id: string;
  name: string;
  description?: string;
  composite?: boolean;
  clientRole?: boolean;
  containerId?: string;
}

export interface KeycloakGroupRepresentation {
  id: string;
  name: string;
  path: string;
  parentId?: string;
  subGroupCount?: number;
  subGroups?: KeycloakGroupRepresentation[];
  realmRoles?: string[];
  attributes?: Record<string, string[]>;
}

export interface ListKeycloakUsersParams {
  search?: string;
  enabled?: boolean;
  first?: number;
  max?: number;
}

export interface CreateKeycloakUserParams {
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled: boolean;
  emailVerified?: boolean;
  password?: string;
  temporaryPassword?: boolean;
}

export interface UpdateKeycloakUserParams {
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  emailVerified?: boolean;
}

export interface ListKeycloakRolesParams {
  search?: string;
  first?: number;
  max?: number;
}

export interface CreateKeycloakRoleParams {
  name: string;
  description?: string;
}

export interface UpdateKeycloakRoleParams {
  description?: string;
}

export interface ListKeycloakGroupsParams {
  search?: string;
  first?: number;
  max?: number;
}

export interface CreateKeycloakGroupParams {
  name: string;
  parentId?: string;
  attributes?: Record<string, string[]>;
}
