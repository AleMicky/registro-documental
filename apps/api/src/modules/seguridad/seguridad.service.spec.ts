import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../integrations/alfresco';
import type { KeycloakAdminService } from '../../integrations/keycloak';
import type { AuthenticatedUser } from '../auth';
import { SeguridadService } from './seguridad.service';

const adminActor: AuthenticatedUser = {
  sub: 'admin-id-1',
  username: 'admin.ende',
  email: 'admin@endeandina.bo',
  name: 'Admin ENDE',
  roles: ['registro_admin'],
};

describe('SeguridadService', () => {
  let service: SeguridadService;
  let keycloakAdmin: {
    getConfig: ReturnType<typeof vi.fn>;
    checkHealth: ReturnType<typeof vi.fn>;
    listUsers: ReturnType<typeof vi.fn>;
    countUsers: ReturnType<typeof vi.fn>;
    getUserById: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    resetUserPassword: ReturnType<typeof vi.fn>;
    deleteUser: ReturnType<typeof vi.fn>;
    getUserRealmRoles: ReturnType<typeof vi.fn>;
    getUserEffectiveRealmRoles: ReturnType<typeof vi.fn>;
    addUserRealmRoles: ReturnType<typeof vi.fn>;
    removeUserRealmRoles: ReturnType<typeof vi.fn>;
    getUserGroups: ReturnType<typeof vi.fn>;
    addUserToGroup: ReturnType<typeof vi.fn>;
    removeUserFromGroup: ReturnType<typeof vi.fn>;
    listRealmRoles: ReturnType<typeof vi.fn>;
    getRealmRoleByName: ReturnType<typeof vi.fn>;
    createRealmRole: ReturnType<typeof vi.fn>;
    updateRealmRole: ReturnType<typeof vi.fn>;
    deleteRealmRole: ReturnType<typeof vi.fn>;
    getUsersInRealmRole: ReturnType<typeof vi.fn>;
    listGroups: ReturnType<typeof vi.fn>;
    getGroupById: ReturnType<typeof vi.fn>;
    createGroup: ReturnType<typeof vi.fn>;
    updateGroup: ReturnType<typeof vi.fn>;
    deleteGroup: ReturnType<typeof vi.fn>;
    getGroupMembers: ReturnType<typeof vi.fn>;
    getGroupRealmRoles: ReturnType<typeof vi.fn>;
    addGroupRealmRoles: ReturnType<typeof vi.fn>;
    removeGroupRealmRoles: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    ensureUserExists: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    keycloakAdmin = {
      getConfig: vi.fn(() => ({
        baseUrl: 'http://keycloak.local:8080',
        realm: 'ende-andina',
        adminClientId: 'sa',
        adminClientSecret: 'secret',
        timeoutMs: 15000,
        adminRoles: ['registro_admin'],
      })),
      checkHealth: vi.fn(),
      listUsers: vi.fn(),
      countUsers: vi.fn(),
      getUserById: vi.fn(),
      createUser: vi.fn(),
      updateUser: vi.fn(),
      resetUserPassword: vi.fn(),
      deleteUser: vi.fn(),
      getUserRealmRoles: vi.fn(),
      getUserEffectiveRealmRoles: vi.fn(),
      addUserRealmRoles: vi.fn(),
      removeUserRealmRoles: vi.fn(),
      getUserGroups: vi.fn(),
      addUserToGroup: vi.fn(),
      removeUserFromGroup: vi.fn(),
      listRealmRoles: vi.fn(),
      getRealmRoleByName: vi.fn(),
      createRealmRole: vi.fn(),
      updateRealmRole: vi.fn(),
      deleteRealmRole: vi.fn(),
      getUsersInRealmRole: vi.fn(),
      listGroups: vi.fn(),
      getGroupById: vi.fn(),
      createGroup: vi.fn(),
      updateGroup: vi.fn(),
      deleteGroup: vi.fn(),
      getGroupMembers: vi.fn(),
      getGroupRealmRoles: vi.fn(),
      addGroupRealmRoles: vi.fn(),
      removeGroupRealmRoles: vi.fn(),
    };

    alfrescoService = {
      ensureUserExists: vi.fn(),
    };

    service = new SeguridadService(
      keycloakAdmin as unknown as KeycloakAdminService,
      alfrescoService as unknown as AlfrescoService,
    );
  });

  describe('getMiAcceso', () => {
    it('detecta correctamente si el usuario puede administrar seguridad', () => {
      expect(service.getMiAcceso(adminActor)).toEqual({
        user: adminActor,
        canManageSecurity: true,
        requiredAdminRoles: ['registro_admin'],
      });

      const operador: AuthenticatedUser = {
        ...adminActor,
        roles: ['registro_operador'],
      };
      expect(service.getMiAcceso(operador).canManageSecurity).toBe(false);
    });
  });

  describe('createUsuario', () => {
    it('crea usuario en Keycloak, asigna roles/grupos y aprovisiona en Alfresco', async () => {
      const createdKcUser = {
        id: 'u-1',
        username: 'carlos.ruiz',
        firstName: 'Carlos',
        lastName: 'Ruiz',
        email: 'carlos.ruiz@endeandina.bo',
        enabled: true,
        emailVerified: true,
        createdTimestamp: 1734700000000,
      };

      keycloakAdmin.listRealmRoles.mockResolvedValueOnce([
        { id: 'r-op', name: 'registro_operador', description: 'Operador' },
      ]);
      keycloakAdmin.createUser.mockResolvedValueOnce(createdKcUser);
      keycloakAdmin.addUserRealmRoles.mockResolvedValueOnce(undefined);
      keycloakAdmin.addUserToGroup.mockResolvedValueOnce(undefined);
      alfrescoService.ensureUserExists.mockResolvedValueOnce({
        personId: 'carlos.ruiz',
        created: true,
      });

      keycloakAdmin.getUserById.mockResolvedValueOnce(createdKcUser);
      keycloakAdmin.getUserRealmRoles.mockResolvedValueOnce([
        { id: 'r-op', name: 'registro_operador', description: 'Operador' },
      ]);
      keycloakAdmin.getUserEffectiveRealmRoles.mockResolvedValueOnce([
        { id: 'r-op', name: 'registro_operador', description: 'Operador' },
      ]);
      keycloakAdmin.getUserGroups.mockResolvedValueOnce([
        { id: 'g-1', name: 'Legal', path: '/Legal' },
      ]);

      const result = await service.createUsuario({
        username: 'carlos.ruiz',
        firstName: 'Carlos',
        lastName: 'Ruiz',
        email: 'carlos.ruiz@endeandina.bo',
        password: 'Password2026!',
        roles: ['registro_operador'],
        groupIds: ['g-1'],
        syncAlfresco: true,
      });

      expect(keycloakAdmin.addUserRealmRoles).toHaveBeenCalledWith('u-1', [
        { id: 'r-op', name: 'registro_operador' },
      ]);
      expect(keycloakAdmin.addUserToGroup).toHaveBeenCalledWith('u-1', 'g-1');
      expect(alfrescoService.ensureUserExists).toHaveBeenCalledWith({
        username: 'carlos.ruiz',
        name: 'Carlos Ruiz',
        email: 'carlos.ruiz@endeandina.bo',
      });
      expect(result.alfrescoSynced).toBe(true);
      expect(result.roles).toHaveLength(1);
      expect(result.groups).toHaveLength(1);
    });

    it('no bloquea la creación en Keycloak si Alfresco falla al aprovisionar', async () => {
      const createdKcUser = {
        id: 'u-2',
        username: 'ana.gomez',
        firstName: 'Ana',
        lastName: 'Gómez',
        email: 'ana@endeandina.bo',
        enabled: true,
      };

      keycloakAdmin.createUser.mockResolvedValueOnce(createdKcUser);
      alfrescoService.ensureUserExists.mockRejectedValueOnce(
        new Error('Alfresco down'),
      );
      keycloakAdmin.getUserById.mockResolvedValueOnce(createdKcUser);
      keycloakAdmin.getUserRealmRoles.mockResolvedValueOnce([]);
      keycloakAdmin.getUserEffectiveRealmRoles.mockResolvedValueOnce([]);
      keycloakAdmin.getUserGroups.mockResolvedValueOnce([]);

      const result = await service.createUsuario({
        username: 'ana.gomez',
        firstName: 'Ana',
        lastName: 'Gómez',
        email: 'ana@endeandina.bo',
        password: 'Password2026!',
      });

      expect(result.id).toBe('u-2');
      expect(result.alfrescoSynced).toBe(false);
    });
  });

  describe('reglas de protección sobre usuarios y roles', () => {
    it('impide que un administrador elimine su propia cuenta', async () => {
      await expect(
        service.deleteUsuario(adminActor.sub, adminActor),
      ).rejects.toThrow(BadRequestException);
      expect(keycloakAdmin.deleteUser).not.toHaveBeenCalled();
    });

    it('impide que un administrador deshabilite su propia cuenta', async () => {
      await expect(
        service.updateUsuario(adminActor.sub, { enabled: false }, adminActor),
      ).rejects.toThrow(BadRequestException);
      expect(keycloakAdmin.updateUser).not.toHaveBeenCalled();
    });

    it('impide eliminar el rol registro_admin y roles del sistema', async () => {
      await expect(service.deleteRol('registro_admin')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.deleteRol('offline_access')).rejects.toThrow(
        BadRequestException,
      );
      await expect(
        service.deleteRol('default-roles-ende-andina'),
      ).rejects.toThrow(BadRequestException);
      expect(keycloakAdmin.deleteRealmRole).not.toHaveBeenCalled();
    });
  });

  describe('syncUsuarioRoles', () => {
    it('calcula diff de roles sin remover roles internos del sistema', async () => {
      keycloakAdmin.listRealmRoles.mockResolvedValueOnce([
        { id: 'r-1', name: 'registro_operador' },
        { id: 'r-2', name: 'registro_consulta' },
        { id: 'r-sys', name: 'default-roles-ende-andina' },
      ]);
      keycloakAdmin.getUserRealmRoles
        .mockResolvedValueOnce([
          { id: 'r-1', name: 'registro_operador' },
          { id: 'r-sys', name: 'default-roles-ende-andina' },
        ])
        .mockResolvedValueOnce([{ id: 'r-2', name: 'registro_consulta' }]);
      keycloakAdmin.getUserById.mockResolvedValueOnce({
        id: 'u-10',
        username: 'user10',
        enabled: true,
      });
      keycloakAdmin.getUserEffectiveRealmRoles.mockResolvedValueOnce([
        { id: 'r-2', name: 'registro_consulta' },
      ]);
      keycloakAdmin.getUserGroups.mockResolvedValueOnce([]);

      await service.syncUsuarioRoles('u-10', {
        roles: ['registro_consulta'],
      });

      expect(keycloakAdmin.addUserRealmRoles).toHaveBeenCalledWith('u-10', [
        { id: 'r-2', name: 'registro_consulta' },
      ]);
      expect(keycloakAdmin.removeUserRealmRoles).toHaveBeenCalledWith('u-10', [
        { id: 'r-1', name: 'registro_operador' },
      ]);
    });
  });
});
