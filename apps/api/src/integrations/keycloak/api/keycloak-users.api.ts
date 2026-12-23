import { BadGatewayException } from '@nestjs/common';
import type {
  CreateKeycloakUserParams,
  KeycloakHealthStatus,
  KeycloakUserRepresentation,
  ListKeycloakUsersParams,
  UpdateKeycloakUserParams,
} from '../types/keycloak-admin.types';
import { KeycloakApiBase } from './keycloak-api.base';

export class KeycloakUsersApi extends KeycloakApiBase {
  async checkHealth(): Promise<KeycloakHealthStatus> {
    const { baseUrl, realm, adminClientSecret } = this.keycloakConfig;

    if (!adminClientSecret) {
      return {
        status: 'down',
        url: baseUrl,
        realm,
        message:
          'Falta configurar KEYCLOAK_ADMIN_CLIENT_SECRET (o KEYCLOAK_CLIENT_SECRET) para acceder a Keycloak Admin API.',
      };
    }

    try {
      const totalUsers = await this.countUsers();
      return {
        status: 'up',
        url: baseUrl,
        realm,
        message: `Keycloak Admin API disponible (${totalUsers} usuario(s) en el realm "${realm}").`,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo conectar con Keycloak Admin API.';
      return {
        status: 'down',
        url: baseUrl,
        realm,
        message,
      };
    }
  }

  // ==================== USUARIOS ====================

  async listUsers(
    params: ListKeycloakUsersParams = {},
  ): Promise<KeycloakUserRepresentation[]> {
    const query = new URLSearchParams({
      briefRepresentation: 'false',
    });

    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (typeof params.enabled === 'boolean') {
      query.set('enabled', String(params.enabled));
    }
    if (typeof params.first === 'number') {
      query.set('first', String(Math.max(0, params.first)));
    }
    if (typeof params.max === 'number') {
      query.set('max', String(Math.max(1, params.max)));
    }

    return this.requestJson<KeycloakUserRepresentation[]>(
      `/users?${query.toString()}`,
      { method: 'GET' },
    );
  }

  async listAllUsers(pageSize = 200): Promise<KeycloakUserRepresentation[]> {
    const all: KeycloakUserRepresentation[] = [];
    let first = 0;

    for (let page = 0; page < 50; page += 1) {
      const batch = await this.listUsers({ first, max: pageSize });
      all.push(...batch);
      if (batch.length < pageSize) {
        break;
      }
      first += batch.length;
    }

    return all;
  }

  async countUsers(
    params: Pick<ListKeycloakUsersParams, 'search' | 'enabled'> = {},
  ): Promise<number> {
    const query = new URLSearchParams();
    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (typeof params.enabled === 'boolean') {
      query.set('enabled', String(params.enabled));
    }

    const suffix = query.toString() ? `?${query.toString()}` : '';
    const count = await this.requestJson<number>(`/users/count${suffix}`, {
      method: 'GET',
    });

    return typeof count === 'number' && Number.isFinite(count) ? count : 0;
  }

  async getUserById(userId: string): Promise<KeycloakUserRepresentation> {
    return this.requestJson<KeycloakUserRepresentation>(
      `/users/${encodeURIComponent(userId)}`,
      { method: 'GET' },
    );
  }

  async findUserByExactUsername(
    username: string,
  ): Promise<KeycloakUserRepresentation | null> {
    const query = new URLSearchParams({
      username: username.trim(),
      exact: 'true',
    });

    const users = await this.requestJson<KeycloakUserRepresentation[]>(
      `/users?${query.toString()}`,
      { method: 'GET' },
    );

    return users[0] ?? null;
  }

  async findUserByExactEmail(
    email: string,
  ): Promise<KeycloakUserRepresentation | null> {
    const query = new URLSearchParams({
      email: email.trim(),
      exact: 'true',
    });

    const users = await this.requestJson<KeycloakUserRepresentation[]>(
      `/users?${query.toString()}`,
      { method: 'GET' },
    );

    return users[0] ?? null;
  }

  async findUserByUsernameOrEmail(
    identifier: string,
  ): Promise<KeycloakUserRepresentation | null> {
    const trimmed = identifier.trim();
    if (!trimmed) return null;

    const byUsername = await this.findUserByExactUsername(trimmed);
    if (byUsername) return byUsername;

    if (trimmed.includes('@')) {
      return this.findUserByExactEmail(trimmed);
    }

    return null;
  }

  async createUser(
    params: CreateKeycloakUserParams,
  ): Promise<KeycloakUserRepresentation> {
    const body: Record<string, unknown> = {
      username: params.username.trim(),
      enabled: params.enabled,
      emailVerified: params.emailVerified ?? true,
    };

    if (params.email?.trim()) {
      body.email = params.email.trim();
    }
    if (params.firstName?.trim()) {
      body.firstName = params.firstName.trim();
    }
    if (params.lastName?.trim()) {
      body.lastName = params.lastName.trim();
    }
    if (params.password) {
      body.credentials = [
        {
          type: 'password',
          value: params.password,
          temporary: params.temporaryPassword ?? false,
        },
      ];
    }

    const response = await this.requestRaw('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const createdId = this.extractIdFromLocation(
      response.headers.get('location'),
    );

    if (createdId) {
      return this.getUserById(createdId);
    }

    const found = await this.findUserByExactUsername(params.username);
    if (!found) {
      throw new BadGatewayException(
        'El usuario fue creado en Keycloak pero no se pudo recuperar su identificador.',
      );
    }

    return found;
  }

  async updateUser(
    userId: string,
    params: UpdateKeycloakUserParams,
  ): Promise<KeycloakUserRepresentation> {
    const current = await this.getUserById(userId);
    const updatedPayload: Record<string, unknown> = {
      username: current.username,
      firstName:
        params.firstName !== undefined
          ? params.firstName.trim()
          : (current.firstName ?? ''),
      lastName:
        params.lastName !== undefined
          ? params.lastName.trim()
          : (current.lastName ?? ''),
      email:
        params.email !== undefined
          ? params.email.trim()
          : (current.email ?? ''),
      enabled: params.enabled !== undefined ? params.enabled : current.enabled,
      emailVerified:
        params.emailVerified !== undefined
          ? params.emailVerified
          : (current.emailVerified ?? true),
    };

    await this.requestVoid(`/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedPayload),
    });

    return this.getUserById(userId);
  }

  async deleteUser(userId: string): Promise<void> {
    await this.requestVoid(`/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
  }
}
