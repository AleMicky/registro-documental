import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KeycloakApiBase } from './api/keycloak-api.base';
import { KeycloakUsersApi } from './api/keycloak-users.api';
import { KeycloakCredentialsApi } from './api/keycloak-credentials.api';
import { KeycloakUserAccessApi } from './api/keycloak-user-access.api';
import { KeycloakRolesApi } from './api/keycloak-roles.api';
import { KeycloakGroupsApi } from './api/keycloak-groups.api';

@Injectable()
export class KeycloakAdminService {
  readonly getConfig: KeycloakApiBase['getConfig'];
  readonly isAdminConfigured: KeycloakApiBase['isAdminConfigured'];
  readonly getAccountConsoleUrl: KeycloakApiBase['getAccountConsoleUrl'];
  readonly checkHealth: KeycloakUsersApi['checkHealth'];
  readonly listUsers: KeycloakUsersApi['listUsers'];
  readonly listAllUsers: KeycloakUsersApi['listAllUsers'];
  readonly countUsers: KeycloakUsersApi['countUsers'];
  readonly getUserById: KeycloakUsersApi['getUserById'];
  readonly findUserByExactUsername: KeycloakUsersApi['findUserByExactUsername'];
  readonly findUserByExactEmail: KeycloakUsersApi['findUserByExactEmail'];
  readonly findUserByUsernameOrEmail: KeycloakUsersApi['findUserByUsernameOrEmail'];
  readonly createUser: KeycloakUsersApi['createUser'];
  readonly updateUser: KeycloakUsersApi['updateUser'];
  readonly resetUserPassword: KeycloakCredentialsApi['resetUserPassword'];
  readonly getUserCredentials: KeycloakCredentialsApi['getUserCredentials'];
  readonly deleteUserCredential: KeycloakCredentialsApi['deleteUserCredential'];
  readonly setUserRequiredActions: KeycloakCredentialsApi['setUserRequiredActions'];
  readonly deleteUser: KeycloakUsersApi['deleteUser'];
  readonly getUserRealmRoles: KeycloakUserAccessApi['getUserRealmRoles'];
  readonly getUserEffectiveRealmRoles: KeycloakUserAccessApi['getUserEffectiveRealmRoles'];
  readonly addUserRealmRoles: KeycloakUserAccessApi['addUserRealmRoles'];
  readonly removeUserRealmRoles: KeycloakUserAccessApi['removeUserRealmRoles'];
  readonly getUserGroups: KeycloakUserAccessApi['getUserGroups'];
  readonly addUserToGroup: KeycloakUserAccessApi['addUserToGroup'];
  readonly removeUserFromGroup: KeycloakUserAccessApi['removeUserFromGroup'];
  readonly listRealmRoles: KeycloakRolesApi['listRealmRoles'];
  readonly getRealmRoleByName: KeycloakRolesApi['getRealmRoleByName'];
  readonly createRealmRole: KeycloakRolesApi['createRealmRole'];
  readonly updateRealmRole: KeycloakRolesApi['updateRealmRole'];
  readonly deleteRealmRole: KeycloakRolesApi['deleteRealmRole'];
  readonly getRealmRoleComposites: KeycloakRolesApi['getRealmRoleComposites'];
  readonly getUsersInRealmRole: KeycloakRolesApi['getUsersInRealmRole'];
  readonly listGroups: KeycloakGroupsApi['listGroups'];
  readonly getGroupById: KeycloakGroupsApi['getGroupById'];
  readonly getGroupChildren: KeycloakGroupsApi['getGroupChildren'];
  readonly createGroup: KeycloakGroupsApi['createGroup'];
  readonly updateGroup: KeycloakGroupsApi['updateGroup'];
  readonly deleteGroup: KeycloakGroupsApi['deleteGroup'];
  readonly getGroupMembers: KeycloakGroupsApi['getGroupMembers'];
  readonly getGroupRealmRoles: KeycloakGroupsApi['getGroupRealmRoles'];
  readonly addGroupRealmRoles: KeycloakGroupsApi['addGroupRealmRoles'];
  readonly removeGroupRealmRoles: KeycloakGroupsApi['removeGroupRealmRoles'];

  constructor(config: ConfigService) {
    const base = new KeycloakApiBase(config);
    const users = new KeycloakUsersApi(config);
    const credentials = new KeycloakCredentialsApi(config, users);
    const userAccess = new KeycloakUserAccessApi(config);
    const roles = new KeycloakRolesApi(config);
    const groups = new KeycloakGroupsApi(config);

    this.getConfig = base.getConfig.bind(base);
    this.isAdminConfigured = base.isAdminConfigured.bind(base);
    this.getAccountConsoleUrl = base.getAccountConsoleUrl.bind(base);
    this.checkHealth = users.checkHealth.bind(users);
    this.listUsers = users.listUsers.bind(users);
    this.listAllUsers = users.listAllUsers.bind(users);
    this.countUsers = users.countUsers.bind(users);
    this.getUserById = users.getUserById.bind(users);
    this.findUserByExactUsername = users.findUserByExactUsername.bind(users);
    this.findUserByExactEmail = users.findUserByExactEmail.bind(users);
    this.findUserByUsernameOrEmail =
      users.findUserByUsernameOrEmail.bind(users);
    this.createUser = users.createUser.bind(users);
    this.updateUser = users.updateUser.bind(users);
    this.resetUserPassword = credentials.resetUserPassword.bind(credentials);
    this.getUserCredentials = credentials.getUserCredentials.bind(credentials);
    this.deleteUserCredential =
      credentials.deleteUserCredential.bind(credentials);
    this.setUserRequiredActions =
      credentials.setUserRequiredActions.bind(credentials);
    this.deleteUser = users.deleteUser.bind(users);
    this.getUserRealmRoles = userAccess.getUserRealmRoles.bind(userAccess);
    this.getUserEffectiveRealmRoles =
      userAccess.getUserEffectiveRealmRoles.bind(userAccess);
    this.addUserRealmRoles = userAccess.addUserRealmRoles.bind(userAccess);
    this.removeUserRealmRoles =
      userAccess.removeUserRealmRoles.bind(userAccess);
    this.getUserGroups = userAccess.getUserGroups.bind(userAccess);
    this.addUserToGroup = userAccess.addUserToGroup.bind(userAccess);
    this.removeUserFromGroup = userAccess.removeUserFromGroup.bind(userAccess);
    this.listRealmRoles = roles.listRealmRoles.bind(roles);
    this.getRealmRoleByName = roles.getRealmRoleByName.bind(roles);
    this.createRealmRole = roles.createRealmRole.bind(roles);
    this.updateRealmRole = roles.updateRealmRole.bind(roles);
    this.deleteRealmRole = roles.deleteRealmRole.bind(roles);
    this.getRealmRoleComposites = roles.getRealmRoleComposites.bind(roles);
    this.getUsersInRealmRole = roles.getUsersInRealmRole.bind(roles);
    this.listGroups = groups.listGroups.bind(groups);
    this.getGroupById = groups.getGroupById.bind(groups);
    this.getGroupChildren = groups.getGroupChildren.bind(groups);
    this.createGroup = groups.createGroup.bind(groups);
    this.updateGroup = groups.updateGroup.bind(groups);
    this.deleteGroup = groups.deleteGroup.bind(groups);
    this.getGroupMembers = groups.getGroupMembers.bind(groups);
    this.getGroupRealmRoles = groups.getGroupRealmRoles.bind(groups);
    this.addGroupRealmRoles = groups.addGroupRealmRoles.bind(groups);
    this.removeGroupRealmRoles = groups.removeGroupRealmRoles.bind(groups);
  }
}
