import type {
  CreateKeycloakRoleParams,
  KeycloakRoleRepresentation,
  KeycloakUserRepresentation,
  ListKeycloakRolesParams,
  UpdateKeycloakRoleParams,
} from '../types/keycloak-admin.types';
import { KeycloakApiBase } from './keycloak-api.base';

export class KeycloakRolesApi extends KeycloakApiBase {
  // ==================== ROLES ====================

  async listRealmRoles(
    params: ListKeycloakRolesParams = {},
  ): Promise<KeycloakRoleRepresentation[]> {
    const query = new URLSearchParams({
      briefRepresentation: 'false',
    });

    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (typeof params.first === 'number') {
      query.set('first', String(Math.max(0, params.first)));
    }
    if (typeof params.max === 'number') {
      query.set('max', String(Math.max(1, params.max)));
    }

    return this.requestJson<KeycloakRoleRepresentation[]>(
      `/roles?${query.toString()}`,
      { method: 'GET' },
    );
  }

  async getRealmRoleByName(
    roleName: string,
  ): Promise<KeycloakRoleRepresentation> {
    return this.requestJson<KeycloakRoleRepresentation>(
      `/roles/${encodeURIComponent(roleName)}`,
      { method: 'GET' },
    );
  }

  async createRealmRole(
    params: CreateKeycloakRoleParams,
  ): Promise<KeycloakRoleRepresentation> {
    const name = params.name.trim();
    await this.requestVoid('/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: params.description?.trim() ?? '',
      }),
    });

    return this.getRealmRoleByName(name);
  }

  async updateRealmRole(
    roleName: string,
    params: UpdateKeycloakRoleParams,
  ): Promise<KeycloakRoleRepresentation> {
    const current = await this.getRealmRoleByName(roleName);
    await this.requestVoid(`/roles/${encodeURIComponent(roleName)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...current,
        name: current.name,
        description: params.description?.trim() ?? '',
      }),
    });

    return this.getRealmRoleByName(roleName);
  }

  async deleteRealmRole(roleName: string): Promise<void> {
    await this.requestVoid(`/roles/${encodeURIComponent(roleName)}`, {
      method: 'DELETE',
    });
  }

  async getRealmRoleComposites(
    roleName: string,
  ): Promise<KeycloakRoleRepresentation[]> {
    return this.requestJson<KeycloakRoleRepresentation[]>(
      `/roles/${encodeURIComponent(roleName)}/composites`,
      { method: 'GET' },
    );
  }

  async getUsersInRealmRole(
    roleName: string,
    first = 0,
    max = 100,
  ): Promise<KeycloakUserRepresentation[]> {
    const query = new URLSearchParams({
      first: String(Math.max(0, first)),
      max: String(Math.max(1, max)),
    });

    return this.requestJson<KeycloakUserRepresentation[]>(
      `/roles/${encodeURIComponent(roleName)}/users?${query.toString()}`,
      { method: 'GET' },
    );
  }
}
