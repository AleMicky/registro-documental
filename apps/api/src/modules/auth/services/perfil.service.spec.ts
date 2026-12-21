import { NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeycloakAdminService } from '../../../integrations/keycloak';
import { PerfilService } from './perfil.service';

describe('PerfilService (perfil y 2FA del usuario)', () => {
  let keycloakAdmin: {
    isAdminConfigured: ReturnType<typeof vi.fn>;
    getUserById: ReturnType<typeof vi.fn>;
    getUserCredentials: ReturnType<typeof vi.fn>;
    getUserGroups: ReturnType<typeof vi.fn>;
    deleteUserCredential: ReturnType<typeof vi.fn>;
    setUserRequiredActions: ReturnType<typeof vi.fn>;
  };
  let service: PerfilService;

  beforeEach(() => {
    const configValues: Record<string, string> = {
      KEYCLOAK_URL: 'https://autenticacion.endeandina.bo',
      KEYCLOAK_REALM: 'ende-andina',
    };

    const config = {
      getOrThrow: vi.fn((key: string) => configValues[key]),
    } as unknown as ConfigService;

    keycloakAdmin = {
      isAdminConfigured: vi.fn(() => true),
      getUserById: vi.fn(),
      getUserCredentials: vi.fn(),
      getUserGroups: vi.fn(),
      deleteUserCredential: vi.fn(),
      setUserRequiredActions: vi.fn(),
    };

    service = new PerfilService(
      config,
      keycloakAdmin as unknown as KeycloakAdminService,
    );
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
