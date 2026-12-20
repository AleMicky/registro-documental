import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildKeycloakAdminConfig,
  type KeycloakAdminConfig,
} from '../../config';
import type {
  CreateKeycloakGroupParams,
  CreateKeycloakRoleParams,
  CreateKeycloakUserParams,
  KeycloakCredentialRepresentation,
  KeycloakGroupRepresentation,
  KeycloakHealthStatus,
  KeycloakRoleRepresentation,
  KeycloakUserRepresentation,
  ListKeycloakGroupsParams,
  ListKeycloakRolesParams,
  ListKeycloakUsersParams,
  UpdateKeycloakRoleParams,
  UpdateKeycloakUserParams,
} from './types/keycloak-admin.types';

interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
  token_type?: string;
}

interface KeycloakErrorBody {
  error?: string;
  error_description?: string;
  errorMessage?: string;
}

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

@Injectable()
export class KeycloakAdminService {
  private readonly logger = new Logger(KeycloakAdminService.name);
  private readonly keycloakConfig: KeycloakAdminConfig;
  private cachedToken: CachedToken | null = null;
  private inflightTokenRequest: Promise<string> | null = null;

  constructor(private readonly config: ConfigService) {
    this.keycloakConfig = buildKeycloakAdminConfig(this.config);
  }

  getConfig(): KeycloakAdminConfig {
    return this.keycloakConfig;
  }

  isAdminConfigured(): boolean {
    return Boolean(this.keycloakConfig.adminClientSecret);
  }

  getAccountConsoleUrl(): string {
    const { baseUrl, realm } = this.keycloakConfig;
    return `${baseUrl}/realms/${encodeURIComponent(realm)}/account`;
  }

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
        params.email !== undefined ? params.email.trim() : (current.email ?? ''),
      enabled:
        params.enabled !== undefined ? params.enabled : current.enabled,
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

  async resetUserPassword(
    userId: string,
    password: string,
    temporary = false,
  ): Promise<void> {
    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/reset-password`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'password',
          value: password,
          temporary,
        }),
      },
    );
  }

  async getUserCredentials(
    userId: string,
  ): Promise<KeycloakCredentialRepresentation[]> {
    return this.requestJson<KeycloakCredentialRepresentation[]>(
      `/users/${encodeURIComponent(userId)}/credentials`,
      { method: 'GET' },
    );
  }

  async deleteUserCredential(
    userId: string,
    credentialId: string,
  ): Promise<void> {
    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/credentials/${encodeURIComponent(credentialId)}`,
      { method: 'DELETE' },
    );
  }

  async setUserRequiredActions(
    userId: string,
    requiredActions: string[],
  ): Promise<KeycloakUserRepresentation> {
    const current = await this.getUserById(userId);
    const uniqueActions = Array.from(
      new Set(requiredActions.map((a) => a.trim()).filter(Boolean)),
    );

    const updatedPayload: Record<string, unknown> = {
      username: current.username,
      firstName: current.firstName ?? '',
      lastName: current.lastName ?? '',
      email: current.email ?? '',
      enabled: current.enabled,
      emailVerified: current.emailVerified ?? true,
      requiredActions: uniqueActions,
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

  // ==================== GRUPOS ====================

  async listGroups(
    params: ListKeycloakGroupsParams = {},
  ): Promise<KeycloakGroupRepresentation[]> {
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

    const groups = await this.requestJson<KeycloakGroupRepresentation[]>(
      `/groups?${query.toString()}`,
      { method: 'GET' },
    );

    return Promise.all(groups.map((group) => this.hydrateSubGroups(group)));
  }

  async getGroupById(groupId: string): Promise<KeycloakGroupRepresentation> {
    const group = await this.requestJson<KeycloakGroupRepresentation>(
      `/groups/${encodeURIComponent(groupId)}`,
      { method: 'GET' },
    );
    return this.hydrateSubGroups(group);
  }

  async getGroupChildren(
    groupId: string,
  ): Promise<KeycloakGroupRepresentation[]> {
    return this.requestJson<KeycloakGroupRepresentation[]>(
      `/groups/${encodeURIComponent(groupId)}/children?briefRepresentation=false`,
      { method: 'GET' },
    );
  }

  async createGroup(
    params: CreateKeycloakGroupParams,
  ): Promise<KeycloakGroupRepresentation> {
    const name = params.name.trim();
    const path = params.parentId
      ? `/groups/${encodeURIComponent(params.parentId)}/children`
      : '/groups';

    const body: Record<string, unknown> = { name };
    if (params.attributes && Object.keys(params.attributes).length > 0) {
      body.attributes = params.attributes;
    }

    const response = await this.requestRaw(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    let createdId = this.extractIdFromLocation(
      response.headers.get('location'),
    );

    if (!createdId) {
      const parsed = (await response
        .json()
        .catch(() => null)) as { id?: string } | null;
      if (parsed?.id) {
        createdId = parsed.id;
      }
    }

    if (createdId) {
      return this.getGroupById(createdId);
    }

    const groups = params.parentId
      ? await this.getGroupChildren(params.parentId)
      : await this.listGroups({ search: name });

    const match = groups.find(
      (g) => g.name.toLowerCase() === name.toLowerCase(),
    );
    if (!match) {
      throw new BadGatewayException(
        'El grupo fue creado en Keycloak pero no se pudo recuperar su identificador.',
      );
    }

    return match;
  }

  async updateGroup(
    groupId: string,
    name: string,
    attributes?: Record<string, string[]>,
  ): Promise<KeycloakGroupRepresentation> {
    const current = await this.getGroupById(groupId);
    const mergedAttributes = attributes ?? current.attributes;
    const payload: Record<string, unknown> = { name: name.trim() };

    if (mergedAttributes && Object.keys(mergedAttributes).length > 0) {
      payload.attributes = mergedAttributes;
    }

    await this.requestVoid(`/groups/${encodeURIComponent(groupId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return this.getGroupById(groupId);
  }

  async deleteGroup(groupId: string): Promise<void> {
    await this.requestVoid(`/groups/${encodeURIComponent(groupId)}`, {
      method: 'DELETE',
    });
  }

  async getGroupMembers(
    groupId: string,
    first = 0,
    max = 100,
  ): Promise<KeycloakUserRepresentation[]> {
    const query = new URLSearchParams({
      first: String(Math.max(0, first)),
      max: String(Math.max(1, max)),
    });

    return this.requestJson<KeycloakUserRepresentation[]>(
      `/groups/${encodeURIComponent(groupId)}/members?${query.toString()}`,
      { method: 'GET' },
    );
  }

  async getGroupRealmRoles(
    groupId: string,
  ): Promise<KeycloakRoleRepresentation[]> {
    return this.requestJson<KeycloakRoleRepresentation[]>(
      `/groups/${encodeURIComponent(groupId)}/role-mappings/realm`,
      { method: 'GET' },
    );
  }

  async addGroupRealmRoles(
    groupId: string,
    roles: Pick<KeycloakRoleRepresentation, 'id' | 'name'>[],
  ): Promise<void> {
    if (roles.length === 0) return;

    await this.requestVoid(
      `/groups/${encodeURIComponent(groupId)}/role-mappings/realm`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      },
    );
  }

  async removeGroupRealmRoles(
    groupId: string,
    roles: Pick<KeycloakRoleRepresentation, 'id' | 'name'>[],
  ): Promise<void> {
    if (roles.length === 0) return;

    await this.requestVoid(
      `/groups/${encodeURIComponent(groupId)}/role-mappings/realm`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      },
    );
  }

  // ==================== INTERNO: AUTH & HTTP ====================

  private async hydrateSubGroups(
    group: KeycloakGroupRepresentation,
    depth = 0,
  ): Promise<KeycloakGroupRepresentation> {
    if (depth >= 5) {
      return { ...group, subGroups: group.subGroups ?? [] };
    }

    let children = group.subGroups ?? [];
    if (children.length === 0 && (group.subGroupCount ?? 0) > 0) {
      try {
        children = await this.getGroupChildren(group.id);
      } catch {
        children = [];
      }
    }

    const hydratedChildren = await Promise.all(
      children.map((child) =>
        this.hydrateSubGroups(
          { ...child, parentId: child.parentId ?? group.id },
          depth + 1,
        ),
      ),
    );

    return {
      ...group,
      subGroups: hydratedChildren,
      subGroupCount: hydratedChildren.length,
    };
  }

  private buildAdminUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.keycloakConfig.baseUrl}/admin/realms/${encodeURIComponent(
      this.keycloakConfig.realm,
    )}${normalizedPath}`;
  }

  private buildTokenUrl(): string {
    return `${this.keycloakConfig.baseUrl}/realms/${encodeURIComponent(
      this.keycloakConfig.realm,
    )}/protocol/openid-connect/token`;
  }

  private async getAdminAccessToken(forceRefresh = false): Promise<string> {
    if (
      !forceRefresh &&
      this.cachedToken &&
      Date.now() < this.cachedToken.expiresAt
    ) {
      return this.cachedToken.accessToken;
    }

    if (!forceRefresh && this.inflightTokenRequest) {
      return this.inflightTokenRequest;
    }

    const { adminClientId, adminClientSecret } = this.keycloakConfig;
    if (!adminClientId || !adminClientSecret) {
      throw new ServiceUnavailableException(
        'Falta configurar KEYCLOAK_ADMIN_CLIENT_ID y KEYCLOAK_ADMIN_CLIENT_SECRET para gestionar Keycloak.',
      );
    }

    const requestPromise = this.fetchServiceAccountToken(
      adminClientId,
      adminClientSecret,
    );
    this.inflightTokenRequest = requestPromise;

    try {
      return await requestPromise;
    } finally {
      if (this.inflightTokenRequest === requestPromise) {
        this.inflightTokenRequest = null;
      }
    }
  }

  private async fetchServiceAccountToken(
    clientId: string,
    clientSecret: string,
  ): Promise<string> {
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    });

    let response: Response;
    try {
      response = await fetch(this.buildTokenUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        signal: AbortSignal.timeout(this.keycloakConfig.timeoutMs),
      });
    } catch (error) {
      this.logger.error(
        `No se pudo obtener token de servicio de Keycloak: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'No se pudo conectar con Keycloak para obtener el token de administración.',
      );
    }

    if (!response.ok) {
      const errorData = (await response
        .json()
        .catch(() => ({}))) as KeycloakErrorBody;
      const detail =
        errorData.error_description ||
        errorData.errorMessage ||
        errorData.error ||
        `HTTP ${response.status}`;

      if (response.status === 400 || response.status === 401) {
        throw new UnauthorizedException(
          `Credenciales inválidas del Service Account de Keycloak: ${detail}`,
        );
      }
      if (response.status === 403) {
        throw new ForbiddenException(
          `El Service Account de Keycloak no tiene autorización: ${detail}`,
        );
      }

      throw new BadGatewayException(
        `Error al solicitar token administrativo a Keycloak: ${detail}`,
      );
    }

    const tokenData = (await response.json()) as KeycloakTokenResponse;
    const ttlSeconds = Math.max((tokenData.expires_in ?? 60) - 30, 10);
    this.cachedToken = {
      accessToken: tokenData.access_token,
      expiresAt: Date.now() + ttlSeconds * 1000,
    };

    return tokenData.access_token;
  }

  private async requestRaw(
    path: string,
    init: RequestInit,
    retried = false,
  ): Promise<Response> {
    const token = await this.getAdminAccessToken(retried);
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    let response: Response;
    try {
      response = await fetch(this.buildAdminUrl(path), {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.keycloakConfig.timeoutMs),
      });
    } catch (error) {
      this.logger.error(
        `Error de conexión hacia Keycloak Admin API (${path}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'No se pudo conectar con Keycloak Admin API.',
      );
    }

    if (response.status === 401 && !retried) {
      this.cachedToken = null;
      return this.requestRaw(path, init, true);
    }

    if (!response.ok) {
      await this.throwHttpException(response);
    }

    return response;
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const response = await this.requestRaw(path, init);
    return (await response.json()) as T;
  }

  private async requestVoid(path: string, init: RequestInit): Promise<void> {
    await this.requestRaw(path, init);
  }

  private async throwHttpException(response: Response): Promise<never> {
    const rawText = await response.text().catch(() => '');
    let errorBody: KeycloakErrorBody = {};

    if (rawText) {
      try {
        errorBody = JSON.parse(rawText) as KeycloakErrorBody;
      } catch {
        errorBody = { errorMessage: rawText };
      }
    }

    const detail =
      errorBody.errorMessage ||
      errorBody.error_description ||
      errorBody.error ||
      `HTTP ${response.status}`;

    switch (response.status) {
      case 400:
        throw new BadRequestException(`Solicitud rechazada por Keycloak: ${detail}`);
      case 401:
        throw new UnauthorizedException(
          `No autorizado en Keycloak Admin API: ${detail}`,
        );
      case 403:
        throw new ForbiddenException(
          `El cliente de servicio no tiene permisos suficientes en Keycloak (verifique los roles de realm-management): ${detail}`,
        );
      case 404:
        throw new NotFoundException(`Recurso no encontrado en Keycloak: ${detail}`);
      case 409:
        throw new ConflictException(`Conflicto en Keycloak: ${detail}`);
      default:
        throw new BadGatewayException(`Error en Keycloak Admin API: ${detail}`);
    }
  }

  private extractIdFromLocation(location: string | null): string | null {
    if (!location) return null;
    const segments = location.split('/').filter(Boolean);
    return segments.length > 0 ? segments[segments.length - 1] : null;
  }
}
