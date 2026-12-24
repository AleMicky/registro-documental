import { AlfrescoService } from '../../../integrations/alfresco';
import {
  fetchAllPages,
  KeycloakAdminService,
} from '../../../integrations/keycloak';
import type { AuthenticatedUser } from '../../auth';
import type {
  AddGrupoMiembrosDto,
  CreateGrupoDto,
  ListGruposQueryDto,
  SyncGrupoRolesDto,
  UpdateGrupoDto,
} from '../dto/grupo.dto';
import type {
  SeguridadGrupo,
  SeguridadGrupoDetalle,
} from '../types/grupos.types';
import { SeguridadAutoProteccionService } from './seguridad-auto-proteccion.service';
import { SeguridadBaseService } from './seguridad-base.service';
import { SeguridadMappersService } from './seguridad-mappers.service';
import { SeguridadGrupoSyncService } from './seguridad-grupo-sync.service';
import { ALFRESCO_GROUP_ID_ATTR } from './seguridad.constants';

export class SeguridadGruposService extends SeguridadBaseService {
  constructor(
    keycloakAdmin: KeycloakAdminService,
    alfrescoService: AlfrescoService,
    private readonly mappers: SeguridadMappersService,
    private readonly groupSync: SeguridadGrupoSyncService,
    private readonly autoProteccion: SeguridadAutoProteccionService,
  ) {
    super(keycloakAdmin, alfrescoService);
  }

  // ==================== GRUPOS ====================

  async listGrupos(query: ListGruposQueryDto): Promise<SeguridadGrupo[]> {
    const groups = await fetchAllPages((first, max) =>
      this.keycloakAdmin.listGroups({ search: query.search, first, max }),
    );

    return groups
      .map((group) => this.mappers.mapGrupo(group))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getGrupoDetalle(groupId: string): Promise<SeguridadGrupoDetalle> {
    const [group, members, roles] = await Promise.all([
      this.keycloakAdmin.getGroupById(groupId),
      fetchAllPages((first, max) =>
        this.keycloakAdmin.getGroupMembers(groupId, first, max),
      ),
      this.keycloakAdmin.getGroupRealmRoles(groupId),
    ]);

    return {
      ...this.mappers.mapGrupo(group),
      members: members.map((user) => this.mappers.mapUsuario(user)),
      roles: roles
        .map((role) => this.mappers.mapRol(role))
        .filter((role) => !role.isSystem),
    };
  }

  async createGrupo(dto: CreateGrupoDto): Promise<SeguridadGrupoDetalle> {
    const resolvedRoles =
      dto.roles && dto.roles.length > 0
        ? await this.mappers.resolveRealmRolesByNames(dto.roles)
        : [];

    const parentGroup = dto.parentId
      ? await this.keycloakAdmin.getGroupById(dto.parentId)
      : null;
    const alfrescoGroupId = this.alfrescoService.toAlfrescoGroupId(dto.name);

    const created = await this.keycloakAdmin.createGroup({
      name: dto.name,
      parentId: dto.parentId,
      attributes: {
        [ALFRESCO_GROUP_ID_ATTR]: [alfrescoGroupId],
      },
    });

    if (resolvedRoles.length > 0) {
      await this.keycloakAdmin.addGroupRealmRoles(
        created.id,
        resolvedRoles.map((role) => ({ id: role.id, name: role.name })),
      );
    }

    const parentAlfrescoGroupId = parentGroup
      ? this.resolveAlfrescoGroupId(parentGroup)
      : undefined;
    const alfrescoSynced = await this.groupSync.tryProvisionAlfrescoGroup(
      created,
      parentAlfrescoGroupId,
    );

    const detail = await this.getGrupoDetalle(created.id);
    return {
      ...detail,
      alfrescoSynced,
    };
  }

  async updateGrupo(
    groupId: string,
    dto: UpdateGrupoDto,
  ): Promise<SeguridadGrupo> {
    const current = await this.keycloakAdmin.getGroupById(groupId);
    const alfrescoGroupId = this.resolveAlfrescoGroupId(current);

    const updated = await this.keycloakAdmin.updateGroup(groupId, dto.name, {
      ...current.attributes,
      [ALFRESCO_GROUP_ID_ATTR]: [alfrescoGroupId],
    });

    const alfrescoSynced = await this.groupSync.trySyncAlfrescoGroupUpdate(
      alfrescoGroupId,
      updated.name,
    );

    return {
      ...this.mappers.mapGrupo(updated),
      alfrescoSynced,
    };
  }

  async deleteGrupo(groupId: string, actor: AuthenticatedUser): Promise<void> {
    await this.autoProteccion.assertConservaAdmin(actor.sub, {
      deletedGroupId: groupId,
    });

    const current = await this.keycloakAdmin.getGroupById(groupId);
    const alfrescoGroupId = this.resolveAlfrescoGroupId(current);

    await this.keycloakAdmin.deleteGroup(groupId);
    await this.groupSync.tryDeleteAlfrescoGroup(alfrescoGroupId);
  }

  async syncGrupoRoles(
    groupId: string,
    dto: SyncGrupoRolesDto,
    actor: AuthenticatedUser,
  ): Promise<SeguridadGrupoDetalle> {
    const [desiredRoles, currentRoles] = await Promise.all([
      this.mappers.resolveRealmRolesByNames(dto.roles),
      this.keycloakAdmin.getGroupRealmRoles(groupId),
    ]);

    const currentNames = new Set(currentRoles.map((role) => role.name));
    const desiredNames = new Set(desiredRoles.map((role) => role.name));

    const toAdd = desiredRoles
      .filter((role) => !currentNames.has(role.name))
      .map((role) => ({ id: role.id, name: role.name }));

    const toRemove = currentRoles
      .filter(
        (role) => !desiredNames.has(role.name) && !this.isSystemRole(role.name),
      )
      .map((role) => ({ id: role.id, name: role.name }));

    if (toRemove.length > 0) {
      await this.autoProteccion.assertConservaAdmin(actor.sub, {
        groupRoles: {
          groupId,
          roles: [
            ...desiredRoles,
            ...currentRoles.filter((role) => this.isSystemRole(role.name)),
          ],
        },
      });
    }

    if (toAdd.length > 0) {
      await this.keycloakAdmin.addGroupRealmRoles(groupId, toAdd);
    }
    if (toRemove.length > 0) {
      await this.keycloakAdmin.removeGroupRealmRoles(groupId, toRemove);
    }

    return this.getGrupoDetalle(groupId);
  }

  async addGrupoMiembros(
    groupId: string,
    dto: AddGrupoMiembrosDto,
  ): Promise<SeguridadGrupoDetalle> {
    await Promise.all(
      dto.userIds.map((userId) =>
        this.keycloakAdmin.addUserToGroup(userId, groupId),
      ),
    );

    const alfrescoSynced = await this.groupSync.tryAddAlfrescoGroupMembers(
      groupId,
      dto.userIds,
    );

    const detail = await this.getGrupoDetalle(groupId);
    return {
      ...detail,
      alfrescoSynced,
    };
  }

  async removeGrupoMiembro(
    groupId: string,
    userId: string,
    actor: AuthenticatedUser,
  ): Promise<void> {
    if (actor.sub === userId) {
      const groups = await this.keycloakAdmin.getUserGroups(userId);
      await this.autoProteccion.assertConservaAdmin(userId, {
        groupIds: groups
          .map((group) => group.id)
          .filter((id) => id !== groupId),
      });
    }

    const [group, user] = await Promise.all([
      this.keycloakAdmin.getGroupById(groupId),
      this.keycloakAdmin.getUserById(userId),
    ]);

    await this.keycloakAdmin.removeUserFromGroup(userId, groupId);
    await this.groupSync.tryRemoveAlfrescoGroupMember(group, user.username);
  }
}
