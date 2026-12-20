import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeycloakAdminService } from './keycloak-admin.service';

function createMockConfig(
  overrides: Record<string, string> = {},
): ConfigService {
  const values: Record<string, string> = {
    KEYCLOAK_URL: 'http://keycloak.local:8080',
    KEYCLOAK_REALM: 'ende-andina',
    KEYCLOAK_ADMIN_CLIENT_ID: 'registro-admin-sa',
    KEYCLOAK_ADMIN_CLIENT_SECRET: 'super-secret',
    KEYCLOAK_ADMIN_TIMEOUT_MS: '5000',
    SEGURIDAD_ADMIN_ROLES: 'registro_admin',
    ...overrides,
  };

  return {
    get: vi.fn((key: string, defaultValue?: unknown) =>
      key in values ? values[key] : defaultValue,
    ),
  } as unknown as ConfigService;
}

function mockTokenResponse(token = 'sa-token-1', expiresIn = 300): Response {
  return new Response(
    JSON.stringify({
      access_token: token,
      expires_in: expiresIn,
      token_type: 'Bearer',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

describe('KeycloakAdminService', () => {
  let service: KeycloakAdminService;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    service = new KeycloakAdminService(createMockConfig());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('checkHealth', () => {
    it('retorna status "down" si no hay secreto configurado', async () => {
      const noSecretService = new KeycloakAdminService(
        createMockConfig({
          KEYCLOAK_ADMIN_CLIENT_SECRET: '',
          KEYCLOAK_CLIENT_SECRET: '',
        }),
      );

      const health = await noSecretService.checkHealth();

      expect(health.status).toBe('down');
      expect(health.message).toContain('KEYCLOAK_ADMIN_CLIENT_SECRET');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('retorna status "up" cuando obtiene token y consulta /users/count', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response('12', {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      const health = await service.checkHealth();

      expect(health).toEqual({
        status: 'up',
        url: 'http://keycloak.local:8080',
        realm: 'ende-andina',
        message: 'Keycloak Admin API disponible (12 usuario(s) en el realm "ende-andina").',
      });
    });
  });

  describe('token cache y reintento 401', () => {
    it('reutiliza el token de servicio en memoria entre llamadas sucesivas', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse('cached-token', 300))
        .mockResolvedValueOnce(
          new Response('5', {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      await service.countUsers();
      await service.listUsers({ first: 0, max: 10 });

      expect(fetchMock).toHaveBeenCalledTimes(3);
      const [tokenUrl] = fetchMock.mock.calls[0] as [string];
      expect(tokenUrl).toBe(
        'http://keycloak.local:8080/realms/ende-andina/protocol/openid-connect/token',
      );
      const [, thirdInit] = fetchMock.mock.calls[2] as [string, RequestInit];
      expect(new Headers(thirdInit.headers).get('authorization')).toBe(
        'Bearer cached-token',
      );
    });

    it('renueva el token y reintenta una vez cuando Keycloak responde 401', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse('expired-token', 300))
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ error: 'invalid_token' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
        .mockResolvedValueOnce(mockTokenResponse('fresh-token', 300))
        .mockResolvedValueOnce(
          new Response('7', {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      const count = await service.countUsers();

      expect(count).toBe(7);
      expect(fetchMock).toHaveBeenCalledTimes(4);
      const [, retryInit] = fetchMock.mock.calls[3] as [string, RequestInit];
      expect(new Headers(retryInit.headers).get('authorization')).toBe(
        'Bearer fresh-token',
      );
    });
  });

  describe('createUser', () => {
    it('extrae el ID del encabezado Location y retorna el usuario creado', async () => {
      const createdUser = {
        id: 'user-uuid-99',
        username: 'maria.lopez',
        firstName: 'María',
        lastName: 'López',
        email: 'maria.lopez@endeandina.bo',
        enabled: true,
      };

      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response(null, {
            status: 201,
            headers: {
              Location:
                'http://keycloak.local:8080/admin/realms/ende-andina/users/user-uuid-99',
            },
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify(createdUser), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      const result = await service.createUser({
        username: 'maria.lopez',
        firstName: 'María',
        lastName: 'López',
        email: 'maria.lopez@endeandina.bo',
        enabled: true,
        password: 'Password2026!',
        temporaryPassword: false,
      });

      expect(result).toEqual(createdUser);
      const [postUrl, postInit] = fetchMock.mock.calls[1] as [
        string,
        RequestInit,
      ];
      expect(postUrl).toBe(
        'http://keycloak.local:8080/admin/realms/ende-andina/users',
      );
      expect(JSON.parse(postInit.body as string)).toMatchObject({
        username: 'maria.lopez',
        enabled: true,
        credentials: [
          {
            type: 'password',
            value: 'Password2026!',
            temporary: false,
          },
        ],
      });
    });
  });

  describe('listGroups', () => {
    it('hidrata subgrupos usando /children cuando subGroupCount > 0 (Keycloak 23+)', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify([
              {
                id: 'grp-root',
                name: 'Gerencia Legal',
                path: '/Gerencia Legal',
                subGroupCount: 1,
                subGroups: [],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify([
              {
                id: 'grp-child',
                name: 'Contratos',
                path: '/Gerencia Legal/Contratos',
                subGroupCount: 0,
                subGroups: [],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const groups = await service.listGroups();

      expect(groups).toHaveLength(1);
      expect(groups[0].subGroups).toHaveLength(1);
      expect(groups[0].subGroups?.[0].name).toBe('Contratos');
      expect(groups[0].subGroups?.[0].parentId).toBe('grp-root');
    });

    it('preserva attributes al renombrar un grupo con updateGroup', async () => {
      const existing = {
        id: 'grp-1',
        name: 'Legal',
        path: '/Legal',
        attributes: { alfrescoGroupId: ['GROUP_LEGAL'] },
        subGroups: [],
      };
      const updated = {
        ...existing,
        name: 'Gerencia Legal',
        path: '/Gerencia Legal',
      };

      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response(JSON.stringify(existing), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
        .mockResolvedValueOnce(new Response(null, { status: 204 }))
        .mockResolvedValueOnce(
          new Response(JSON.stringify(updated), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      const result = await service.updateGroup('grp-1', 'Gerencia Legal');
      expect(result.name).toBe('Gerencia Legal');
      const [, putInit] = fetchMock.mock.calls[2] as [string, RequestInit];
      expect(putInit.method).toBe('PUT');
      expect(JSON.parse(putInit.body as string)).toEqual({
        name: 'Gerencia Legal',
        attributes: { alfrescoGroupId: ['GROUP_LEGAL'] },
      });
    });
  });

  describe('mapeo de errores HTTP', () => {
    it('traduce 409 a ConflictException', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ errorMessage: 'User exists with same username' }),
            { status: 409, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      await expect(
        service.createUser({
          username: 'duplicado',
          enabled: true,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('traduce 403 a ForbiddenException', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ error: 'Forbidden' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      await expect(service.listRealmRoles()).rejects.toThrow(ForbiddenException);
    });

    it('traduce 404 a NotFoundException', async () => {
      fetchMock
        .mockResolvedValueOnce(mockTokenResponse())
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ error: 'Not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      await expect(service.getUserById('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
