import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeycloakAdminService } from '../../integrations/keycloak';
import { AuthService } from './auth.service';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'RS256', typ: 'JWT' }),
  ).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature`;
}

describe('AuthService (2FA / TOTP con Keycloak)', () => {
  const originalFetch = globalThis.fetch;
  let fetchMock: ReturnType<typeof vi.fn>;
  let keycloakAdmin: {
    isAdminConfigured: ReturnType<typeof vi.fn>;
    findUserByUsernameOrEmail: ReturnType<typeof vi.fn>;
    getUserById: ReturnType<typeof vi.fn>;
    getUserCredentials: ReturnType<typeof vi.fn>;
    getUserGroups: ReturnType<typeof vi.fn>;
    deleteUserCredential: ReturnType<typeof vi.fn>;
    setUserRequiredActions: ReturnType<typeof vi.fn>;
  };
  let service: AuthService;

  beforeEach(() => {
    fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const configValues: Record<string, string> = {
      KEYCLOAK_URL: 'https://autenticacion.endeandina.bo',
      KEYCLOAK_REALM: 'ende-andina',
      KEYCLOAK_CLIENT_ID: 'registro-documental-web',
    };

    const config = {
      getOrThrow: vi.fn((key: string) => configValues[key]),
      get: vi.fn((key: string, defaultValue?: string) =>
        key in configValues ? configValues[key] : defaultValue,
      ),
    } as unknown as ConfigService;

    keycloakAdmin = {
      isAdminConfigured: vi.fn(() => true),
      findUserByUsernameOrEmail: vi.fn(),
      getUserById: vi.fn(),
      getUserCredentials: vi.fn(),
      getUserGroups: vi.fn(),
      deleteUserCredential: vi.fn(),
      setUserRequiredActions: vi.fn(),
    };

    service = new AuthService(
      config,
      keycloakAdmin as unknown as KeycloakAdminService,
    );
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('envía totp a Keycloak cuando se proporciona en login', async () => {
    const accessToken = makeFakeJwt({
      sub: 'user-1',
      preferred_username: 'juan.perez',
      email: 'juan.perez@ende.bo',
      name: 'Juan Pérez',
      realm_access: { roles: ['registro_operador'] },
    });

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          access_token: accessToken,
          refresh_token: 'refresh-1',
          expires_in: 300,
          refresh_expires_in: 1800,
          token_type: 'Bearer',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const session = await service.login({
      username: 'juan.perez',
      password: 'SecretPassword123',
      totp: '654321',
    });

    expect(session.user.username).toBe('juan.perez');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(typeof init.body).toBe('string');
    const sentParams = new URLSearchParams(
      typeof init.body === 'string' ? init.body : '',
    );
    expect(sentParams.get('grant_type')).toBe('password');
    expect(sentParams.get('totp')).toBe('654321');
  });

  it('responde TOTP_REQUIRED cuando Keycloak rechaza y el usuario tiene OTP configurado', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'invalid_grant',
          error_description: 'Invalid user credentials',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    keycloakAdmin.findUserByUsernameOrEmail.mockResolvedValueOnce({
      id: 'user-otp-1',
      username: 'juan.perez',
      enabled: true,
      requiredActions: [],
    });
    keycloakAdmin.getUserCredentials.mockResolvedValueOnce([
      { id: 'cred-1', type: 'otp', userLabel: 'Google Authenticator' },
    ]);

    try {
      await service.login({
        username: 'juan.perez',
        password: 'SecretPassword123',
      });
      expect.unreachable('Debió lanzar UnauthorizedException');
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      const response = (error as UnauthorizedException).getResponse() as {
        code?: string;
      };
      expect(response.code).toBe('TOTP_REQUIRED');
    }
  });

  it('responde TOTP_SETUP_REQUIRED con URL de cuenta cuando falta CONFIGURE_TOTP', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'invalid_grant',
          error_description: 'Account is not fully set up',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    keycloakAdmin.findUserByUsernameOrEmail.mockResolvedValueOnce({
      id: 'user-setup-1',
      username: 'ana.lopez',
      enabled: true,
      requiredActions: ['CONFIGURE_TOTP'],
    });

    try {
      await service.login({
        username: 'ana.lopez',
        password: 'SecretPassword123',
      });
      expect.unreachable('Debió lanzar UnauthorizedException');
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      const response = (error as UnauthorizedException).getResponse() as {
        code?: string;
        accountSetupUrl?: string;
      };
      expect(response.code).toBe('TOTP_SETUP_REQUIRED');
      expect(response.accountSetupUrl).toBe(
        'https://autenticacion.endeandina.bo/realms/ende-andina/account',
      );
    }
  });

  it('responde INVALID_TOTP_OR_CREDENTIALS si se envió código totp inválido', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'invalid_grant',
          error_description: 'Invalid user credentials',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    try {
      await service.login({
        username: 'juan.perez',
        password: 'SecretPassword123',
        totp: '000000',
      });
      expect.unreachable('Debió lanzar UnauthorizedException');
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      const response = (error as UnauthorizedException).getResponse() as {
        code?: string;
      };
      expect(response.code).toBe('INVALID_TOTP_OR_CREDENTIALS');
    }
  });

  it('retorna el perfil del usuario con sus dispositivos OTP y grupos', async () => {
    keycloakAdmin.getUserById.mockResolvedValueOnce({
      id: 'user-1',
      username: 'juan.perez',
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan.perez@ende.bo',
      emailVerified: true,
      enabled: true,
      createdTimestamp: 1735689600000,
      requiredActions: [],
    });
    keycloakAdmin.getUserCredentials.mockResolvedValueOnce([
      { id: 'pass-1', type: 'password' },
      {
        id: 'otp-1',
        type: 'otp',
        userLabel: 'Mi celular',
        createdDate: 1735689600000,
      },
    ]);
    keycloakAdmin.getUserGroups.mockResolvedValueOnce([
      { id: 'grp-1', name: 'Legal', path: '/Legal' },
    ]);

    const profile = await service.getMyProfile({
      sub: 'user-1',
      username: 'juan.perez',
      email: 'juan.perez@ende.bo',
      name: 'Juan Pérez',
      roles: ['registro_operador'],
    });

    expect(profile.twoFactor.enabled).toBe(true);
    expect(profile.twoFactor.credentials).toHaveLength(1);
    expect(profile.twoFactor.credentials[0].label).toBe('Mi celular');
    expect(profile.groups).toEqual([
      { id: 'grp-1', name: 'Legal', path: '/Legal' },
    ]);
  });

  it('impide eliminar credenciales que no sean OTP del propio usuario', async () => {
    keycloakAdmin.getUserCredentials.mockResolvedValueOnce([
      { id: 'pass-1', type: 'password' },
    ]);

    await expect(
      service.removeMyTwoFactorCredential(
        {
          sub: 'user-1',
          username: 'juan.perez',
          email: 'juan.perez@ende.bo',
          name: 'Juan Pérez',
          roles: [],
        },
        'pass-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(keycloakAdmin.deleteUserCredential).not.toHaveBeenCalled();
  });
});
