import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { buildPaginatedResponse, type PaginatedResponse } from '../../common';
import { AlfrescoService } from '../../integrations/alfresco';
import {
  KeycloakAdminService,
  type KeycloakGroupRepresentation,
  type KeycloakHealthStatus,
  type KeycloakRoleRepresentation,
  type KeycloakUserRepresentation,
} from '../../integrations/keycloak';
import type { AuthenticatedUser } from '../auth';
import type {
  AddGrupoMiembrosDto,
  CreateGrupoDto,
  ListGruposQueryDto,
  SyncGrupoRolesDto,
  UpdateGrupoDto,
} from './dto/grupo.dto';
import type {
  CreateRolDto,
  ListRolesQueryDto,
  UpdateRolDto,
} from './dto/rol.dto';
import type {
  CreateUsuarioDto,
  ListUsuariosQueryDto,
  ResetPasswordDto,
  SyncUsuarioGruposDto,
  SyncUsuarioRolesDto,
  UpdateUsuarioDto,
} from './dto/usuario.dto';
import type {
  SeguridadAccesoResponse,
  SeguridadGrupo,
  SeguridadGrupoDetalle,
  SeguridadGrupoResumen,
  SeguridadRol,
  SeguridadRolDetalle,
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
} from './types/seguridad.types';

const SYSTEM_ROLES = new Set(['offline_access', 'uma_authorization']);

@Injectable()
export class SeguridadService {
  private readonly logger = new Logger(SeguridadService.name);

  constructor(
    private readonly keycloakAdmin: KeycloakAdminService,
    private readonly alfrescoService: AlfrescoService,
  ) {}

  getMiAcceso(user: AuthenticatedUser): SeguridadAccesoResponse {
    const requiredAdminRoles = this.keycloakAdmin.getConfig().adminRoles;
    const canManageSecurity = requiredAdminRoles.some((role) =>
      user.roles.includes(role),
    );

    return {
      user,
      canManageSecurity,
      requiredAdminRoles,
    };
  }

  checkHealth(): Promise<KeycloakHealthStatus> {
    return this.keycloakAdmin.checkHealth();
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
      users.map((user) => this.mapUsuario(user)),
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
      ...this.mapUsuario(user),
      roles: directRoles
        .map((role) => this.mapRol(role))
        .filter((role) => !role.isSystem),
      effectiveRoles: effectiveRoles
        .map((role) => this.mapRol(role))
        .filter((role) => !role.isSystem),
      groups: groups.map((group) => this.mapGrupoResumen(group)),
    };
  }

  async createUsuario(
    dto: CreateUsuarioDto,
  ): Promise<SeguridadUsuarioDetalle> {
    const resolvedRoles =
      dto.roles && dto.roles.length > 0
        ? await this.resolveRealmRolesByNames(dto.roles)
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
      alfrescoSynced = await this.tryProvisionAlfrescoUser(created);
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

    return this.mapUsuario(updated);
  }

  async resetUsuarioPassword(
    userId: string,
    dto: ResetPasswordDto,
  ): Promise<{ ok: boolean }> {
    await this.keycloakAdmin.resetUserPassword(
      userId,
      dto.password,
      dto.temporary ?? false,
    );
    return { ok: true };
  }

  async deleteUsuario(userId: string, actor: AuthenticatedUser): Promise<void> {
    if (actor.sub === userId) {
      throw new BadRequestException(
        'No puede eliminar su propia cuenta de usuario.',
      );
    }

    await this.keycloakAdmin.deleteUser(userId);
  }

  async syncUsuarioRoles(
    userId: string,
    dto: SyncUsuarioRolesDto,
  ): Promise<SeguridadUsuarioDetalle> {
    const [desiredRoles, currentRoles] = await Promise.all([
      this.resolveRealmRolesByNames(dto.roles),
      this.keycloakAdmin.getUserRealmRoles(userId),
    ]);

    const currentNames = new Set(currentRoles.map((role) => role.name));
    const desiredNames = new Set(desiredRoles.map((role) => role.name));

    const toAdd = desiredRoles
      .filter((role) => !currentNames.has(role.name))
      .map((role) => ({ id: role.id, name: role.name }));

    const toRemove = currentRoles
      .filter(
        (role) =>
          !desiredNames.has(role.name) && !this.isSystemRole(role.name),
      )
      .map((role) => ({ id: role.id, name: role.name }));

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
  ): Promise<SeguridadUsuarioDetalle> {
    const currentGroups = await this.keycloakAdmin.getUserGroups(userId);
    const currentIds = new Set(currentGroups.map((group) => group.id));
    const desiredIds = new Set(dto.groupIds);

    const toAdd = dto.groupIds.filter((id) => !currentIds.has(id));
    const toRemove = currentGroups
      .filter((group) => !desiredIds.has(group.id))
      .map((group) => group.id);

    await Promise.all([
      ...toAdd.map((groupId) =>
        this.keycloakAdmin.addUserToGroup(userId, groupId),
      ),
      ...toRemove.map((groupId) =>
        this.keycloakAdmin.removeUserFromGroup(userId, groupId),
      ),
    ]);

    return this.getUsuarioDetalle(userId);
  }

  // ==================== ROLES ====================

  async listRoles(query: ListRolesQueryDto): Promise<SeguridadRol[]> {
    const roles = await this.keycloakAdmin.listRealmRoles({
      search: query.search,
      first: 0,
      max: 200,
    });

    const mapped = roles.map((role) => this.mapRol(role));
    const filtered = query.includeSystem
      ? mapped
      : mapped.filter((role) => !role.isSystem);

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  async getRolDetalle(roleName: string): Promise<SeguridadRolDetalle> {
    const [role, users] = await Promise.all([
      this.keycloakAdmin.getRealmRoleByName(roleName),
      this.keycloakAdmin.getUsersInRealmRole(roleName, 0, 100),
    ]);

    return {
      ...this.mapRol(role),
      users: users.map((user) => this.mapUsuario(user)),
    };
  }

  async createRol(dto: CreateRolDto): Promise<SeguridadRol> {
    const created = await this.keycloakAdmin.createRealmRole({
      name: dto.name,
      description: dto.description,
    });
    return this.mapRol(created);
  }

  async updateRol(roleName: string, dto: UpdateRolDto): Promise<SeguridadRol> {
    if (this.isSystemRole(roleName)) {
      throw new BadRequestException(
        'No se permite modificar roles internos del sistema Keycloak.',
      );
    }

    const updated = await this.keycloakAdmin.updateRealmRole(roleName, {
      description: dto.description,
    });
    return this.mapRol(updated);
  }

  async deleteRol(roleName: string): Promise<void> {
    if (this.isProtectedRole(roleName)) {
      throw new BadRequestException(
        `El rol "${roleName}" está protegido y no puede eliminarse.`,
      );
    }

    await this.keycloakAdmin.deleteRealmRole(roleName);
  }

  // ==================== GRUPOS ====================

  async listGrupos(query: ListGruposQueryDto): Promise<SeguridadGrupo[]> {
    const groups = await this.keycloakAdmin.listGroups({
      search: query.search,
      first: 0,
      max: 200,
    });

    return groups
      .map((group) => this.mapGrupo(group))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getGrupoDetalle(groupId: string): Promise<SeguridadGrupoDetalle> {
    const [group, members, roles] = await Promise.all([
      this.keycloakAdmin.getGroupById(groupId),
      this.keycloakAdmin.getGroupMembers(groupId, 0, 100),
      this.keycloakAdmin.getGroupRealmRoles(groupId),
    ]);

    return {
      ...this.mapGrupo(group),
      members: members.map((user) => this.mapUsuario(user)),
      roles: roles
        .map((role) => this.mapRol(role))
        .filter((role) => !role.isSystem),
    };
  }

  async createGrupo(dto: CreateGrupoDto): Promise<SeguridadGrupoDetalle> {
    const resolvedRoles =
      dto.roles && dto.roles.length > 0
        ? await this.resolveRealmRolesByNames(dto.roles)
        : [];

    const created = await this.keycloakAdmin.createGroup({
      name: dto.name,
      parentId: dto.parentId,
    });

    if (resolvedRoles.length > 0) {
      await this.keycloakAdmin.addGroupRealmRoles(
        created.id,
        resolvedRoles.map((role) => ({ id: role.id, name: role.name })),
      );
    }

    return this.getGrupoDetalle(created.id);
  }

  async updateGrupo(
    groupId: string,
    dto: UpdateGrupoDto,
  ): Promise<SeguridadGrupo> {
    const updated = await this.keycloakAdmin.updateGroup(groupId, dto.name);
    return this.mapGrupo(updated);
  }

  async deleteGrupo(groupId: string): Promise<void> {
    await this.keycloakAdmin.deleteGroup(groupId);
  }

  async syncGrupoRoles(
    groupId: string,
    dto: SyncGrupoRolesDto,
  ): Promise<SeguridadGrupoDetalle> {
    const [desiredRoles, currentRoles] = await Promise.all([
      this.resolveRealmRolesByNames(dto.roles),
      this.keycloakAdmin.getGroupRealmRoles(groupId),
    ]);

    const currentNames = new Set(currentRoles.map((role) => role.name));
    const desiredNames = new Set(desiredRoles.map((role) => role.name));

    const toAdd = desiredRoles
      .filter((role) => !currentNames.has(role.name))
      .map((role) => ({ id: role.id, name: role.name }));

    const toRemove = currentRoles
      .filter(
        (role) =>
          !desiredNames.has(role.name) && !this.isSystemRole(role.name),
      )
      .map((role) => ({ id: role.id, name: role.name }));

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
    return this.getGrupoDetalle(groupId);
  }

  async removeGrupoMiembro(groupId: string, userId: string): Promise<void> {
    await this.keycloakAdmin.removeUserFromGroup(userId, groupId);
  }

  // ==================== HELPERS ====================

  private isSystemRole(roleName: string): boolean {
    return (
      SYSTEM_ROLES.has(roleName) || roleName.startsWith('default-roles-')
    );
  }

  private isProtectedRole(roleName: string): boolean {
    const adminRoles = this.keycloakAdmin.getConfig().adminRoles;
    return this.isSystemRole(roleName) || adminRoles.includes(roleName);
  }

  private async resolveRealmRolesByNames(
    roleNames: string[],
  ): Promise<KeycloakRoleRepresentation[]> {
    const uniqueNames = Array.from(
      new Set(roleNames.map((name) => name.trim()).filter(Boolean)),
    );
    if (uniqueNames.length === 0) {
      return [];
    }

    const available = await this.keycloakAdmin.listRealmRoles({
      first: 0,
      max: 500,
    });
    const byName = new Map(available.map((role) => [role.name, role]));

    const missing: string[] = [];
    const resolved: KeycloakRoleRepresentation[] = [];

    for (const name of uniqueNames) {
      const found = byName.get(name);
      if (!found) {
        missing.push(name);
      } else {
        resolved.push(found);
      }
    }

    if (missing.length > 0) {
      throw new BadRequestException(
        `Los siguientes roles no existen en Keycloak: ${missing.join(', ')}.`,
      );
    }

    return resolved;
  }

  private async tryProvisionAlfrescoUser(
    user: KeycloakUserRepresentation,
  ): Promise<boolean> {
    try {
      const fullName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      await this.alfrescoService.ensureUserExists({
        username: user.username,
        name: fullName || user.username,
        email: user.email,
      });
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo sincronizar automáticamente el usuario "${user.username}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private mapUsuario(user: KeycloakUserRepresentation): SeguridadUsuario {
    const firstName = user.firstName ?? '';
    const lastName = user.lastName ?? '';
    const fullName =
      [firstName, lastName].filter(Boolean).join(' ').trim() || user.username;

    return {
      id: user.id,
      username: user.username,
      firstName,
      lastName,
      fullName,
      email: user.email ?? '',
      emailVerified: Boolean(user.emailVerified),
      enabled: Boolean(user.enabled),
      createdAt:
        typeof user.createdTimestamp === 'number'
          ? new Date(user.createdTimestamp).toISOString()
          : null,
      requiredActions: user.requiredActions ?? [],
    };
  }

  private mapRol(role: KeycloakRoleRepresentation): SeguridadRol {
    return {
      id: role.id,
      name: role.name,
      description: role.description ?? '',
      composite: Boolean(role.composite),
      isSystem: this.isSystemRole(role.name),
      isProtected: this.isProtectedRole(role.name),
    };
  }

  private mapGrupoResumen(
    group: KeycloakGroupRepresentation,
  ): SeguridadGrupoResumen {
    return {
      id: group.id,
      name: group.name,
      path: group.path,
    };
  }

  private mapGrupo(group: KeycloakGroupRepresentation): SeguridadGrupo {
    const subGroups = (group.subGroups ?? [])
      .map((child) => this.mapGrupo(child))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      id: group.id,
      name: group.name,
      path: group.path,
      parentId: group.parentId,
      subGroupCount: subGroups.length,
      subGroups,
      realmRoles: (group.realmRoles ?? []).filter(
        (role) => !this.isSystemRole(role),
      ),
    };
  }
}
