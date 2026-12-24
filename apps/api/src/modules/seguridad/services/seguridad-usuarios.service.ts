import { BadRequestException } from '@nestjs/common';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
} from '../../../common';
import { AlfrescoService } from '../../../integrations/alfresco';
import { KeycloakAdminService } from '../../../integrations/keycloak';
import type { AuthenticatedUser } from '../../auth';
import type {
  CreateUsuarioDto,
  ListUsuariosQueryDto,
  ResetPasswordDto,
  SyncUsuarioGruposDto,
  SyncUsuarioRolesDto,
  UpdateUsuarioDto,
} from '../dto/usuario.dto';
import type {
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
} from '../types/usuarios.types';
import { SeguridadAutoProteccionService } from './seguridad-auto-proteccion.service';
import { SeguridadBaseService } from './seguridad-base.service';
import { SeguridadMappersService } from './seguridad-mappers.service';
import { SeguridadUsuarioSyncService } from './seguridad-usuario-sync.service';
import { SeguridadGrupoSyncService } from './seguridad-grupo-sync.service';

export class SeguridadUsuariosService extends SeguridadBaseService {
  constructor(
    keycloakAdmin: KeycloakAdminService,
    alfrescoService: AlfrescoService,
    private readonly mappers: SeguridadMappersService,
    private readonly userSync: SeguridadUsuarioSyncService,
    private readonly groupSync: SeguridadGrupoSyncService,
    private readonly autoProteccion: SeguridadAutoProteccionService,
  ) {
    super(keycloakAdmin, alfrescoService);
  }

  // ==================== USUARIOS ====================

  async listUsuarios(
    query: ListUsuariosQueryDto,
  ): Promise<PaginatedResponse<SeguridadUsuario>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const first = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.keycloakAdmin.listUsers({
        search: query.search,
        enabled: query.enabled,
        first,
        max: limit,
      }),
      this.keycloakAdmin.countUsers({
        search: query.search,
        enabled: query.enabled,
      }),
    ]);

    return buildPaginatedResponse(
      users.map((user) => this.mappers.mapUsuario(user)),
      total,
      page,
      limit,
    );
  }

  async getUsuarioDetalle(userId: string): Promise<SeguridadUsuarioDetalle> {
    const [user, directRoles, effectiveRoles, groups] = await Promise.all([
      this.keycloakAdmin.getUserById(userId),
      this.keycloakAdmin.getUserRealmRoles(userId),
      this.keycloakAdmin.getUserEffectiveRealmRoles(userId),
      this.keycloakAdmin.getUserGroups(userId),
    ]);

    return {
      ...this.mappers.mapUsuario(user),
      roles: directRoles
        .map((role) => this.mappers.mapRol(role))
        .filter((role) => !role.isSystem),
      effectiveRoles: effectiveRoles
        .map((role) => this.mappers.mapRol(role))
        .filter((role) => !role.isSystem),
      groups: groups.map((group) => this.mappers.mapGrupoResumen(group)),
    };
  }

  async createUsuario(dto: CreateUsuarioDto): Promise<SeguridadUsuarioDetalle> {
    const resolvedRoles =
      dto.roles && dto.roles.length > 0
        ? await this.mappers.resolveRealmRolesByNames(dto.roles)
        : [];

    const created = await this.keycloakAdmin.createUser({
      username: dto.username,
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      enabled: dto.enabled ?? true,
      password: dto.password,
      temporaryPassword: dto.temporaryPassword ?? false,
    });

    if (resolvedRoles.length > 0) {
      await this.keycloakAdmin.addUserRealmRoles(
        created.id,
        resolvedRoles.map((role) => ({ id: role.id, name: role.name })),
      );
    }

    if (dto.groupIds && dto.groupIds.length > 0) {
      await Promise.all(
        dto.groupIds.map((groupId) =>
          this.keycloakAdmin.addUserToGroup(created.id, groupId),
        ),
      );
    }

    let alfrescoSynced: boolean | undefined;
    if (dto.syncAlfresco !== false) {
      alfrescoSynced = await this.userSync.tryProvisionAlfrescoUser(created, {
        password: dto.password,
        groupIds: dto.groupIds,
      });
    }

    const detail = await this.getUsuarioDetalle(created.id);
    return {
      ...detail,
      alfrescoSynced,
    };
  }

  async updateUsuario(
    userId: string,
    dto: UpdateUsuarioDto,
    actor: AuthenticatedUser,
  ): Promise<SeguridadUsuario> {
    if (actor.sub === userId && dto.enabled === false) {
      throw new BadRequestException(
        'No puede deshabilitar su propia cuenta de usuario.',
      );
    }

    const updated = await this.keycloakAdmin.updateUser(userId, {
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      enabled: dto.enabled,
    });

    const alfrescoSynced =
      await this.userSync.trySyncAlfrescoUserUpdate(updated);

    return {
      ...this.mappers.mapUsuario(updated),
      alfrescoSynced,
    };
  }

  async resetUsuarioPassword(
    userId: string,
    dto: ResetPasswordDto,
  ): Promise<{ ok: boolean; alfrescoSynced?: boolean }> {
    await this.keycloakAdmin.resetUserPassword(
      userId,
      dto.password,
      dto.temporary ?? false,
    );

    const alfrescoSynced = await this.userSync.trySyncAlfrescoUserPassword(
      userId,
      dto.password,
    );

    return { ok: true, alfrescoSynced };
  }

  async deleteUsuario(userId: string, actor: AuthenticatedUser): Promise<void> {
    if (actor.sub === userId) {
      throw new BadRequestException(
        'No puede eliminar su propia cuenta de usuario.',
      );
    }

    const user = await this.keycloakAdmin.getUserById(userId);
    await this.keycloakAdmin.deleteUser(userId);
    await this.userSync.tryDeactivateAlfrescoUser(user.username);
  }

  async syncUsuarioRoles(
    userId: string,
    dto: SyncUsuarioRolesDto,
    actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const [desiredRoles, currentRoles] = await Promise.all([
      this.mappers.resolveRealmRolesByNames(dto.roles),
      this.keycloakAdmin.getUserRealmRoles(userId),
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

    if (actor.sub === userId) {
      await this.autoProteccion.assertConservaAdmin(userId, {
        directRoles: [
          ...desiredRoles,
          ...currentRoles.filter((role) => this.isSystemRole(role.name)),
        ],
      });
    }

    if (toAdd.length > 0) {
      await this.keycloakAdmin.addUserRealmRoles(userId, toAdd);
    }
    if (toRemove.length > 0) {
      await this.keycloakAdmin.removeUserRealmRoles(userId, toRemove);
    }

    return this.getUsuarioDetalle(userId);
  }

  async syncUsuarioGrupos(
    userId: string,
    dto: SyncUsuarioGruposDto,
    actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioDetalle> {
    const [user, currentGroups] = await Promise.all([
      this.keycloakAdmin.getUserById(userId),
      this.keycloakAdmin.getUserGroups(userId),
    ]);
    const currentIds = new Set(currentGroups.map((group) => group.id));
    const desiredIds = new Set(dto.groupIds);

    const toAdd = dto.groupIds.filter((id) => !currentIds.has(id));
    const removedGroups = currentGroups.filter(
      (group) => !desiredIds.has(group.id),
    );
    const toRemove = removedGroups.map((group) => group.id);

    if (actor.sub === userId && toRemove.length > 0) {
      await this.autoProteccion.assertConservaAdmin(userId, {
        groupIds: dto.groupIds,
      });
    }

    await Promise.all([
      ...toAdd.map((groupId) =>
        this.keycloakAdmin.addUserToGroup(userId, groupId),
      ),
      ...toRemove.map((groupId) =>
        this.keycloakAdmin.removeUserFromGroup(userId, groupId),
      ),
    ]);

    const alfrescoSynced = await this.groupSync.trySyncAlfrescoUserGroupDiff(
      user,
      toAdd,
      removedGroups,
    );

    const detail = await this.getUsuarioDetalle(userId);
    return {
      ...detail,
      alfrescoSynced,
    };
  }
}
