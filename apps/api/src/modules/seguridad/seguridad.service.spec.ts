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
      keycloakAdmin.getGroupById.mockResolvedValueOnce({
        id: 'g-1',
        name: 'Legal',
        path: '/Legal',
        attributes: { alfrescoGroupId: ['GROUP_LEGAL'] },
      });
      alfrescoService.ensureUserExists.mockResolvedValueOnce({
        personId: 'carlos.ruiz',
        created: true,
      });
      alfrescoService.ensureGroupExists.mockResolvedValueOnce({
        id: 'GROUP_LEGAL',
        displayName: 'Legal',
        created: false,
      });
      alfrescoService.addGroupMember.mockResolvedValueOnce(undefined);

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
        firstName: 'Carlos',
        lastName: 'Ruiz',
        name: 'Carlos Ruiz',
        email: 'carlos.ruiz@endeandina.bo',
        enabled: true,
        password: 'Password2026!',
      });
      expect(alfrescoService.addGroupMember).toHaveBeenCalledWith(
        'GROUP_LEGAL',
        'carlos.ruiz',
        'PERSON',
      );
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
      await service.deleteGrupo('g-10');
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

      const result = await service.syncUsuarioGrupos('u-30', {
        groupIds: ['g-new'],
      });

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
