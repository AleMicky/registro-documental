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
    listAllUsers: ReturnType<typeof vi.fn>;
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
    updateUser: ReturnType<typeof vi.fn>;
    deactivateUser: ReturnType<typeof vi.fn>;
    listAllPeople: ReturnType<typeof vi.fn>;
    listUserGroups: ReturnType<typeof vi.fn>;
    toAlfrescoGroupId: ReturnType<typeof vi.fn>;
    ensureGroupExists: ReturnType<typeof vi.fn>;
    updateGroup: ReturnType<typeof vi.fn>;
    deleteGroup: ReturnType<typeof vi.fn>;
    addGroupMember: ReturnType<typeof vi.fn>;
    removeGroupMember: ReturnType<typeof vi.fn>;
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
      listAllUsers: vi.fn(),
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
      updateUser: vi.fn(),
      deactivateUser: vi.fn(),
      listAllPeople: vi.fn(),
      listUserGroups: vi.fn(),
      toAlfrescoGroupId: vi.fn((name: string) =>
        name.startsWith('GROUP_')
          ? name
          : `GROUP_${name
              .trim()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-zA-Z0-9._-]+/g, '_')
              .replace(/^_+|_+$/g, '')
              .toUpperCase()}`,
      ),
      ensureGroupExists: vi.fn(),
      updateGroup: vi.fn(),
      deleteGroup: vi.fn(),
      addGroupMember: vi.fn(),
      removeGroupMember: vi.fn(),
    };

    service = new SeguridadService(
      keycloakAdmin as unknown as KeycloakAdminService,
      alfrescoService as unknown as AlfrescoService,
    );
  });

  describe('sincronización de edición, baja y grupos con Alfresco', () => {
    it('sincroniza edición y deshabilitación de usuario hacia Alfresco', async () => {
      const updatedKcUser = {
        id: 'u-20',
        username: 'maria.lopez',
        firstName: 'María Elena',
        lastName: 'López',
        email: 'mlopez@endeandina.bo',
        enabled: false,
      };
      keycloakAdmin.updateUser.mockResolvedValueOnce(updatedKcUser);
      alfrescoService.updateUser.mockResolvedValueOnce({
        personId: 'maria.lopez',
        updated: true,
        created: false,
      });

      const result = await service.updateUsuario(
        'u-20',
        { firstName: 'María Elena', enabled: false },
        adminActor,
      );

      expect(alfrescoService.updateUser).toHaveBeenCalledWith('maria.lopez', {
        firstName: 'María Elena',
        lastName: 'López',
        name: 'María Elena López',
        email: 'mlopez@endeandina.bo',
        enabled: false,
        createIfMissing: false,
      });
      expect(result.alfrescoSynced).toBe(true);
    });

    it('al eliminar usuario en Keycloak lo da de baja (deshabilita) en Alfresco', async () => {
      keycloakAdmin.getUserById.mockResolvedValueOnce({
        id: 'u-21',
        username: 'pedro.soto',
        enabled: true,
      });
      keycloakAdmin.deleteUser.mockResolvedValueOnce(undefined);
      alfrescoService.deactivateUser.mockResolvedValueOnce({
        personId: 'pedro.soto',
        deactivated: true,
      });

      await service.deleteUsuario('u-21', adminActor);

      expect(keycloakAdmin.deleteUser).toHaveBeenCalledWith('u-21');
      expect(alfrescoService.deactivateUser).toHaveBeenCalledWith('pedro.soto');
    });
  });
});
