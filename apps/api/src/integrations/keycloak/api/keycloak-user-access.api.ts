import type {
  KeycloakGroupRepresentation,
  KeycloakRoleRepresentation,
} from '../types/keycloak-admin.types';
import { KeycloakApiBase } from './keycloak-api.base';

export class KeycloakUserAccessApi extends KeycloakApiBase {
  async getUserRealmRoles(
    userId: string,
  ): Promise<KeycloakRoleRepresentation[]> {
    return this.requestJson<KeycloakRoleRepresentation[]>(
      `/users/${encodeURIComponent(userId)}/role-mappings/realm`,
      { method: 'GET' },
    );
  }

  async getUserEffectiveRealmRoles(
    userId: string,
  ): Promise<KeycloakRoleRepresentation[]> {
    return this.requestJson<KeycloakRoleRepresentation[]>(
      `/users/${encodeURIComponent(userId)}/role-mappings/realm/composite`,
      { method: 'GET' },
    );
  }

  async addUserRealmRoles(
    userId: string,
    roles: Pick<KeycloakRoleRepresentation, 'id' | 'name'>[],
  ): Promise<void> {
    if (roles.length === 0) return;

    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/role-mappings/realm`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      },
    );
  }

  async removeUserRealmRoles(
    userId: string,
    roles: Pick<KeycloakRoleRepresentation, 'id' | 'name'>[],
  ): Promise<void> {
    if (roles.length === 0) return;

    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/role-mappings/realm`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      },
    );
  }

  async getUserGroups(userId: string): Promise<KeycloakGroupRepresentation[]> {
    return this.requestJson<KeycloakGroupRepresentation[]>(
      `/users/${encodeURIComponent(userId)}/groups`,
      { method: 'GET' },
    );
  }

  async addUserToGroup(userId: string, groupId: string): Promise<void> {
    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/groups/${encodeURIComponent(groupId)}`,
      { method: 'PUT' },
    );
  }

  async removeUserFromGroup(userId: string, groupId: string): Promise<void> {
    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/groups/${encodeURIComponent(groupId)}`,
      { method: 'DELETE' },
    );
  }
}
