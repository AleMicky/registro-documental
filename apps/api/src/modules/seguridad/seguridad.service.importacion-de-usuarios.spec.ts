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

  describe('importación de usuarios desde Alfresco hacia Keycloak', () => {
    it('lista preview clasificando pendientes, existentes y cuentas de sistema', async () => {
      alfrescoService.listAllPeople.mockResolvedValueOnce([
        { id: 'admin', firstName: 'Administrator', enabled: true },
        { id: 'guest', firstName: 'Guest', enabled: false },
        {
          id: 'ana.silva',
          firstName: 'Ana',
          lastName: 'Silva',
          email: 'ana@endeandina.bo',
          enabled: true,
        },
        {
          id: 'juan.perez',
          firstName: 'Juan',
          lastName: 'Pérez',
          email: 'juan@endeandina.bo',
          enabled: true,
        },
      ]);
      keycloakAdmin.listAllUsers.mockResolvedValueOnce([
        { id: 'kc-1', username: 'ana.silva', enabled: true },
      ]);

      const preview = await service.listAlfrescoUsuariosParaImportar();

      expect(preview.summary).toEqual({
        totalAlfresco: 4,
        pendingImport: 1,
        alreadyInKeycloak: 1,
        systemExcluded: 2,
      });
      expect(preview.users[0].username).toBe('juan.perez');
      expect(preview.users[0].existsInKeycloak).toBe(false);
    });

    it('importa usuarios pendientes de Alfresco a Keycloak junto con sus grupos organizacionales', async () => {
      keycloakAdmin.listRealmRoles.mockResolvedValueOnce([
        { id: 'r-consulta', name: 'registro_consulta' },
      ]);
      alfrescoService.listAllPeople.mockResolvedValueOnce([
        { id: 'admin', firstName: 'Administrator', enabled: true },
        {
          id: 'ana.silva',
          firstName: 'Ana',
          lastName: 'Silva',
          email: 'ana@endeandina.bo',
          enabled: true,
        },
        {
          id: 'juan.perez',
          firstName: 'Juan',
          lastName: 'Pérez',
          email: 'juan@endeandina.bo',
          enabled: true,
        },
      ]);
      keycloakAdmin.listAllUsers.mockResolvedValueOnce([
        { id: 'kc-ana', username: 'ana.silva', enabled: true },
      ]);
      keycloakAdmin.listGroups.mockResolvedValueOnce([]);
      keycloakAdmin.createUser.mockResolvedValueOnce({
        id: 'kc-juan',
        username: 'juan.perez',
        firstName: 'Juan',
        lastName: 'Pérez',
        email: 'juan@endeandina.bo',
        enabled: true,
      });
      keycloakAdmin.addUserRealmRoles.mockResolvedValueOnce(undefined);
      alfrescoService.listUserGroups.mockResolvedValueOnce([
        { id: 'GROUP_EVERYONE', displayName: 'EVERYONE' },
        {
          id: 'GROUP_site_legal_SiteCollaborator',
          displayName: 'site_legal_SiteCollaborator',
        },
        { id: 'GROUP_GERENCIA_LEGAL', displayName: 'Gerencia Legal' },
      ]);
      keycloakAdmin.createGroup.mockResolvedValueOnce({
        id: 'kc-grp-legal',
        name: 'Gerencia Legal',
        path: '/Gerencia Legal',
        attributes: { alfrescoGroupId: ['GROUP_GERENCIA_LEGAL'] },
      });
      keycloakAdmin.addUserToGroup.mockResolvedValueOnce(undefined);

      const result = await service.importarUsuariosAlfresco({
        defaultPassword: 'Temporal2026!',
        temporaryPassword: true,
        roles: ['registro_consulta'],
        syncGroups: true,
      });

      expect(result.importedCount).toBe(1);
      expect(result.skippedCount).toBe(1);
      expect(result.failedCount).toBe(0);
      expect(result.groupsCreatedCount).toBe(1);
      expect(keycloakAdmin.createUser).toHaveBeenCalledWith({
        username: 'juan.perez',
        firstName: 'Juan',
        lastName: 'Pérez',
        email: 'juan@endeandina.bo',
        enabled: true,
        emailVerified: true,
        password: 'Temporal2026!',
        temporaryPassword: true,
      });
      expect(keycloakAdmin.createGroup).toHaveBeenCalledWith({
        name: 'Gerencia Legal',
        attributes: { alfrescoGroupId: ['GROUP_GERENCIA_LEGAL'] },
      });
      expect(keycloakAdmin.addUserToGroup).toHaveBeenCalledWith(
        'kc-juan',
        'kc-grp-legal',
      );
      expect(result.items).toEqual([
        {
          username: 'ana.silva',
          status: 'skipped',
          keycloakUserId: 'kc-ana',
          reason: 'Ya existe en Keycloak.',
        },
        {
          username: 'juan.perez',
          status: 'imported',
          keycloakUserId: 'kc-juan',
          groupsAssigned: ['Gerencia Legal'],
        },
      ]);
    });
  });
});
