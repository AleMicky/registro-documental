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
    it('sincroniza creación, renombrado y eliminación de grupos con Alfresco', async () => {
      const createdGroup = {
        id: 'g-10',
        name: 'Gerencia Legal',
        path: '/Gerencia Legal',
        attributes: { alfrescoGroupId: ['GROUP_GERENCIA_LEGAL'] },
        subGroups: [],
      };
      keycloakAdmin.createGroup.mockResolvedValueOnce(createdGroup);
      alfrescoService.ensureGroupExists.mockResolvedValueOnce({
        id: 'GROUP_GERENCIA_LEGAL',
        displayName: 'Gerencia Legal',
        created: true,
      });
      keycloakAdmin.getGroupById
        .mockResolvedValueOnce(createdGroup) // getGrupoDetalle
        .mockResolvedValueOnce(createdGroup) // updateGrupo current
        .mockResolvedValueOnce({
          ...createdGroup,
          name: 'Gerencia Legal y Normativa',
        }); // deleteGrupo current
      keycloakAdmin.getGroupMembers.mockResolvedValueOnce([]);
      keycloakAdmin.getGroupRealmRoles.mockResolvedValueOnce([]);

      const created = await service.createGrupo({ name: 'Gerencia Legal' });
      expect(created.alfrescoSynced).toBe(true);
      expect(alfrescoService.ensureGroupExists).toHaveBeenCalledWith({
        id: 'GROUP_GERENCIA_LEGAL',
        displayName: 'Gerencia Legal',
        parentGroupId: undefined,
      });

      keycloakAdmin.updateGroup.mockResolvedValueOnce({
        ...createdGroup,
        name: 'Gerencia Legal y Normativa',
      });
      alfrescoService.updateGroup.mockResolvedValueOnce({
        id: 'GROUP_GERENCIA_LEGAL',
        displayName: 'Gerencia Legal y Normativa',
      });

      const renamed = await service.updateGrupo('g-10', {
        name: 'Gerencia Legal y Normativa',
      });
      expect(renamed.alfrescoSynced).toBe(true);
      expect(alfrescoService.updateGroup).toHaveBeenCalledWith(
        'GROUP_GERENCIA_LEGAL',
        'Gerencia Legal y Normativa',
      );

      keycloakAdmin.deleteGroup.mockResolvedValueOnce(undefined);
      alfrescoService.deleteGroup.mockResolvedValueOnce(undefined);
      keycloakAdmin.getUserRealmRoles.mockResolvedValueOnce([]);
      keycloakAdmin.getUserGroups.mockResolvedValueOnce([]);
      keycloakAdmin.listGroups.mockResolvedValueOnce([]);
      await service.deleteGrupo('g-10', {
        sub: 'actor-admin',
        username: 'admin.test',
        email: '',
        name: '',
        roles: ['registro_admin'],
      });
      expect(alfrescoService.deleteGroup).toHaveBeenCalledWith(
        'GROUP_GERENCIA_LEGAL',
        true,
      );
    });

    it('sincroniza diff de grupos de un usuario (altas y bajas) en Alfresco', async () => {
      const kcUser = {
        id: 'u-30',
        username: 'luis.vega',
        firstName: 'Luis',
        lastName: 'Vega',
        email: 'luis@endeandina.bo',
        enabled: true,
      };
      const oldGroup = {
        id: 'g-old',
        name: 'Archivo',
        path: '/Archivo',
        attributes: { alfrescoGroupId: ['GROUP_ARCHIVO'] },
      };
      const newGroup = {
        id: 'g-new',
        name: 'Gerencia Legal',
        path: '/Gerencia Legal',
        attributes: { alfrescoGroupId: ['GROUP_GERENCIA_LEGAL'] },
      };

      keycloakAdmin.getUserById
        .mockResolvedValueOnce(kcUser)
        .mockResolvedValueOnce(kcUser);
      keycloakAdmin.getUserGroups
        .mockResolvedValueOnce([oldGroup])
        .mockResolvedValueOnce([newGroup]);
      keycloakAdmin.addUserToGroup.mockResolvedValueOnce(undefined);
      keycloakAdmin.removeUserFromGroup.mockResolvedValueOnce(undefined);
      keycloakAdmin.getGroupById.mockResolvedValueOnce(newGroup);
      alfrescoService.ensureUserExists.mockResolvedValueOnce({
        personId: 'luis.vega',
        created: false,
      });
      alfrescoService.ensureGroupExists.mockResolvedValueOnce({
        id: 'GROUP_GERENCIA_LEGAL',
        displayName: 'Gerencia Legal',
        created: false,
      });
      alfrescoService.addGroupMember.mockResolvedValueOnce(undefined);
      alfrescoService.removeGroupMember.mockResolvedValueOnce(undefined);
      keycloakAdmin.getUserRealmRoles.mockResolvedValueOnce([]);
      keycloakAdmin.getUserEffectiveRealmRoles.mockResolvedValueOnce([]);

      const result = await service.syncUsuarioGrupos(
        'u-30',
        {
          groupIds: ['g-new'],
        },
        {
          sub: 'actor-admin',
          username: 'admin.test',
          email: '',
          name: '',
          roles: ['registro_admin'],
        },
      );

      expect(result.alfrescoSynced).toBe(true);
      expect(alfrescoService.addGroupMember).toHaveBeenCalledWith(
        'GROUP_GERENCIA_LEGAL',
        'luis.vega',
        'PERSON',
      );
      expect(alfrescoService.removeGroupMember).toHaveBeenCalledWith(
        'GROUP_ARCHIVO',
        'luis.vega',
      );
    });
  });
});
