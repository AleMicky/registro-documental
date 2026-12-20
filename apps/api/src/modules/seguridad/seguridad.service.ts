import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { buildPaginatedResponse, type PaginatedResponse } from '../../common';
import {
  AlfrescoService,
  type AlfrescoPerson,
} from '../../integrations/alfresco';
import {
  KeycloakAdminService,
  type KeycloakGroupRepresentation,
  type KeycloakHealthStatus,
  type KeycloakRoleRepresentation,
  type KeycloakUserRepresentation,
} from '../../integrations/keycloak';
import type { AuthenticatedUser } from '../auth';
import type { ImportAlfrescoUsersDto } from './dto/alfresco-sync.dto';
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
  ResetTwoFactorDto,
  SyncUsuarioGruposDto,
  SyncUsuarioRolesDto,
  UpdateUsuarioDto,
} from './dto/usuario.dto';
import type { SeguridadAccesoResponse } from './types/acceso.types';
import type {
  AlfrescoUsuarioImportable,
  AlfrescoUsuariosPreviewResponse,
  ImportAlfrescoUserItemResult,
  ImportAlfrescoUsersResult,
  ReconciliacionEjecutarResult,
  ReconciliacionGroupIssue,
  ReconciliacionItemResult,
  ReconciliacionPreviewResponse,
  ReconciliacionUserIssue,
} from './types/alfresco-sync.types';
import type {
  SeguridadGrupo,
  SeguridadGrupoDetalle,
  SeguridadGrupoResumen,
} from './types/grupos.types';
import type { SeguridadRol, SeguridadRolDetalle } from './types/roles.types';
import type {
  ResetUsuarioTwoFactorResult,
  SeguridadUsuario,
  SeguridadUsuarioDetalle,
  SeguridadUsuarioTwoFactorStatus,
} from './types/usuarios.types';

const SYSTEM_ROLES = new Set(['offline_access', 'uma_authorization']);
const ALFRESCO_SYSTEM_USERS = new Set(['guest', 'system', 'admin']);
const ALFRESCO_GROUP_ID_ATTR = 'alfrescoGroupId';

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
      alfrescoSynced = await this.tryProvisionAlfrescoUser(created, {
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

    const alfrescoSynced = await this.trySyncAlfrescoUserUpdate(updated);

    return {
      ...this.mapUsuario(updated),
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

    const alfrescoSynced = await this.trySyncAlfrescoUserPassword(
      userId,
      dto.password,
    );

    return { ok: true, alfrescoSynced };
  }

  async getMiTwoFactorStatus(
    actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const accountConsoleUrl = this.keycloakAdmin.getAccountConsoleUrl();
    if (!this.keycloakAdmin.isAdminConfigured() || !actor.sub) {
      return {
        userId: actor.sub,
        username: actor.username,
        enabled: false,
        setupRequired: false,
        credentials: [],
        accountConsoleUrl,
        adminApiAvailable: false,
      };
    }

    try {
      return await this.getUsuarioTwoFactorStatus(actor.sub);
    } catch (error) {
      this.logger.warn(
        `No se pudo consultar el estado 2FA del usuario ${actor.username}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return {
        userId: actor.sub,
        username: actor.username,
        enabled: false,
        setupRequired: false,
        credentials: [],
        accountConsoleUrl,
        adminApiAvailable: false,
      };
    }
  }

  async getUsuarioTwoFactorStatus(
    userId: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const [user, credentials] = await Promise.all([
      this.keycloakAdmin.getUserById(userId),
      this.keycloakAdmin.getUserCredentials(userId),
    ]);

    const otpCredentials = credentials
      .filter((cred) => cred.type.toLowerCase() === 'otp')
      .map((cred) => ({
        id: cred.id,
        label: cred.userLabel?.trim() || 'Autenticador OTP',
        createdAt:
          typeof cred.createdDate === 'number'
            ? new Date(cred.createdDate).toISOString()
            : null,
      }));

    return {
      userId: user.id,
      username: user.username,
      enabled: otpCredentials.length > 0,
      setupRequired: (user.requiredActions ?? []).includes('CONFIGURE_TOTP'),
      credentials: otpCredentials,
      accountConsoleUrl: this.keycloakAdmin.getAccountConsoleUrl(),
      adminApiAvailable: true,
    };
  }

  async requireUsuarioTwoFactor(
    userId: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const current = await this.keycloakAdmin.getUserById(userId);
    const nextActions = Array.from(
      new Set([...(current.requiredActions ?? []), 'CONFIGURE_TOTP']),
    );
    await this.keycloakAdmin.setUserRequiredActions(userId, nextActions);
    return this.getUsuarioTwoFactorStatus(userId);
  }

  async clearRequireUsuarioTwoFactor(
    userId: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const current = await this.keycloakAdmin.getUserById(userId);
    const nextActions = (current.requiredActions ?? []).filter(
      (action) => action !== 'CONFIGURE_TOTP',
    );
    await this.keycloakAdmin.setUserRequiredActions(userId, nextActions);
    return this.getUsuarioTwoFactorStatus(userId);
  }

  async resetUsuarioTwoFactor(
    userId: string,
    dto: ResetTwoFactorDto = {},
  ): Promise<ResetUsuarioTwoFactorResult> {
    const [current, credentials] = await Promise.all([
      this.keycloakAdmin.getUserById(userId),
      this.keycloakAdmin.getUserCredentials(userId),
    ]);

    const otpCredentials = credentials.filter(
      (cred) => cred.type.toLowerCase() === 'otp',
    );

    for (const credential of otpCredentials) {
      await this.keycloakAdmin.deleteUserCredential(userId, credential.id);
    }

    if (dto.requireSetup) {
      const nextActions = Array.from(
        new Set([...(current.requiredActions ?? []), 'CONFIGURE_TOTP']),
      );
      await this.keycloakAdmin.setUserRequiredActions(userId, nextActions);
    }

    const status = await this.getUsuarioTwoFactorStatus(userId);
    return {
      removedCount: otpCredentials.length,
      status,
    };
  }

  async deleteUsuario(userId: string, actor: AuthenticatedUser): Promise<void> {
    if (actor.sub === userId) {
      throw new BadRequestException(
        'No puede eliminar su propia cuenta de usuario.',
      );
    }

    const user = await this.keycloakAdmin.getUserById(userId);
    await this.keycloakAdmin.deleteUser(userId);
    await this.tryDeactivateAlfrescoUser(user.username);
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

    await Promise.all([
      ...toAdd.map((groupId) =>
        this.keycloakAdmin.addUserToGroup(userId, groupId),
      ),
      ...toRemove.map((groupId) =>
        this.keycloakAdmin.removeUserFromGroup(userId, groupId),
      ),
    ]);

    const alfrescoSynced = await this.trySyncAlfrescoUserGroupDiff(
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
    const alfrescoSynced = await this.tryProvisionAlfrescoGroup(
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

    const alfrescoSynced = await this.trySyncAlfrescoGroupUpdate(
      alfrescoGroupId,
      updated.name,
    );

    return {
      ...this.mapGrupo(updated),
      alfrescoSynced,
    };
  }

  async deleteGrupo(groupId: string): Promise<void> {
    const current = await this.keycloakAdmin.getGroupById(groupId);
    const alfrescoGroupId = this.resolveAlfrescoGroupId(current);

    await this.keycloakAdmin.deleteGroup(groupId);
    await this.tryDeleteAlfrescoGroup(alfrescoGroupId);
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

    const alfrescoSynced = await this.tryAddAlfrescoGroupMembers(
      groupId,
      dto.userIds,
    );

    const detail = await this.getGrupoDetalle(groupId);
    return {
      ...detail,
      alfrescoSynced,
    };
  }

  async removeGrupoMiembro(groupId: string, userId: string): Promise<void> {
    const [group, user] = await Promise.all([
      this.keycloakAdmin.getGroupById(groupId),
      this.keycloakAdmin.getUserById(userId),
    ]);

    await this.keycloakAdmin.removeUserFromGroup(userId, groupId);
    await this.tryRemoveAlfrescoGroupMember(group, user.username);
  }

  // ==================== IMPORTACIÓN DESDE ALFRESCO ====================

  async listAlfrescoUsuariosParaImportar(): Promise<AlfrescoUsuariosPreviewResponse> {
    const [alfrescoPeople, keycloakUsers] = await Promise.all([
      this.alfrescoService.listAllPeople(),
      this.keycloakAdmin.listAllUsers(),
    ]);

    const keycloakByUsername = new Map(
      keycloakUsers.map((user) => [user.username.toLowerCase(), user]),
    );

    const users: AlfrescoUsuarioImportable[] = alfrescoPeople
      .map((person) => this.mapAlfrescoImportable(person, keycloakByUsername))
      .sort((a, b) => {
        const rank = (u: AlfrescoUsuarioImportable) => {
          if (u.isSystem) return 3;
          if (u.existsInKeycloak) return 2;
          if (!u.enabled) return 1;
          return 0;
        };
        const diff = rank(a) - rank(b);
        return diff !== 0 ? diff : a.username.localeCompare(b.username, 'es');
      });

    const systemExcluded = users.filter((u) => u.isSystem).length;
    const alreadyInKeycloak = users.filter(
      (u) => !u.isSystem && u.existsInKeycloak,
    ).length;
    const pendingImport = users.filter(
      (u) => !u.isSystem && !u.existsInKeycloak,
    ).length;

    return {
      summary: {
        totalAlfresco: users.length,
        pendingImport,
        alreadyInKeycloak,
        systemExcluded,
      },
      users,
    };
  }

  async importarUsuariosAlfresco(
    dto: ImportAlfrescoUsersDto,
  ): Promise<ImportAlfrescoUsersResult> {
    const resolvedRoles =
      dto.roles && dto.roles.length > 0
        ? await this.resolveRealmRolesByNames(dto.roles)
        : [];

    const syncGroups = dto.syncGroups !== false;
    const includeDisabled = dto.includeDisabled === true;
    const temporaryPassword = dto.temporaryPassword !== false;

    const [alfrescoPeople, keycloakUsers, existingGroups] = await Promise.all([
      this.alfrescoService.listAllPeople(),
      this.keycloakAdmin.listAllUsers(),
      syncGroups
        ? this.keycloakAdmin.listGroups({ first: 0, max: 500 })
        : Promise.resolve([]),
    ]);

    const alfrescoByUsername = new Map(
      alfrescoPeople.map((person) => [person.id.toLowerCase(), person]),
    );
    const keycloakByUsername = new Map(
      keycloakUsers.map((user) => [user.username.toLowerCase(), user]),
    );

    const flatGroups = this.flattenKeycloakGroups(existingGroups);
    const kcGroupsByAlfrescoId = new Map<string, KeycloakGroupRepresentation>();
    const kcGroupsByName = new Map<string, KeycloakGroupRepresentation>();
    for (const group of flatGroups) {
      const alfId = this.resolveAlfrescoGroupId(group);
      kcGroupsByAlfrescoId.set(alfId.toLowerCase(), group);
      kcGroupsByName.set(group.name.toLowerCase(), group);
    }

    const requestedUsernames =
      dto.usernames && dto.usernames.length > 0
        ? dto.usernames.map((u) => u.trim()).filter(Boolean)
        : null;

    const items: ImportAlfrescoUserItemResult[] = [];
    let importedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let groupsCreatedCount = 0;

    const candidates: AlfrescoPerson[] = [];
    if (requestedUsernames) {
      for (const requested of requestedUsernames) {
        const person = alfrescoByUsername.get(requested.toLowerCase());
        if (!person) {
          failedCount += 1;
          items.push({
            username: requested,
            status: 'failed',
            reason: 'El usuario no existe en Alfresco.',
          });
        } else {
          candidates.push(person);
        }
      }
    } else {
      for (const person of alfrescoPeople) {
        if (this.isAlfrescoSystemUser(person.id)) {
          continue;
        }
        if (person.enabled === false && !includeDisabled) {
          continue;
        }
        candidates.push(person);
      }
    }

    for (const person of candidates) {
      const existingKc = keycloakByUsername.get(person.id.toLowerCase());
      if (existingKc) {
        skippedCount += 1;
        items.push({
          username: person.id,
          status: 'skipped',
          keycloakUserId: existingKc.id,
          reason: 'Ya existe en Keycloak.',
        });
        continue;
      }

      try {
        const createdKc = await this.keycloakAdmin.createUser({
          username: person.id,
          firstName: person.firstName?.trim() || undefined,
          lastName: person.lastName?.trim() || undefined,
          email: person.email?.trim() || undefined,
          enabled: person.enabled !== false,
          emailVerified: true,
          password: dto.defaultPassword,
          temporaryPassword,
        });

        keycloakByUsername.set(person.id.toLowerCase(), createdKc);

        if (resolvedRoles.length > 0) {
          await this.keycloakAdmin.addUserRealmRoles(
            createdKc.id,
            resolvedRoles.map((role) => ({ id: role.id, name: role.name })),
          );
        }

        const groupsAssigned: string[] = [];
        if (syncGroups) {
          const alfrescoGroups = await this.alfrescoService.listUserGroups(
            person.id,
          );
          const customGroups = alfrescoGroups.filter(
            (group) => !this.isAlfrescoSystemGroup(group.id),
          );

          for (const alfGroup of customGroups) {
            const groupName =
              alfGroup.displayName?.trim() ||
              alfGroup.id.replace(/^GROUP_/, '');

            let kcGroup =
              kcGroupsByAlfrescoId.get(alfGroup.id.toLowerCase()) ??
              kcGroupsByName.get(groupName.toLowerCase());

            if (!kcGroup) {
              kcGroup = await this.keycloakAdmin.createGroup({
                name: groupName,
                attributes: {
                  [ALFRESCO_GROUP_ID_ATTR]: [alfGroup.id],
                },
              });
              kcGroupsByAlfrescoId.set(alfGroup.id.toLowerCase(), kcGroup);
              kcGroupsByName.set(kcGroup.name.toLowerCase(), kcGroup);
              groupsCreatedCount += 1;
            }

            await this.keycloakAdmin.addUserToGroup(createdKc.id, kcGroup.id);
            groupsAssigned.push(kcGroup.name);
          }
        }

        importedCount += 1;
        items.push({
          username: person.id,
          status: 'imported',
          keycloakUserId: createdKc.id,
          groupsAssigned,
        });
      } catch (error) {
        failedCount += 1;
        items.push({
          username: person.id,
          status: 'failed',
          reason:
            error instanceof Error
              ? error.message
              : 'Error inesperado al importar el usuario.',
        });
      }
    }

    return {
      totalEvaluated: items.length,
      importedCount,
      skippedCount,
      failedCount,
      groupsCreatedCount,
      items,
    };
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
    options: { password?: string; groupIds?: string[] } = {},
  ): Promise<boolean> {
    try {
      const fullName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      await this.alfrescoService.ensureUserExists({
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        name: fullName || user.username,
        email: user.email,
        enabled: user.enabled,
        password: options.password,
      });

      if (options.groupIds && options.groupIds.length > 0) {
        const groups = await Promise.all(
          options.groupIds.map((groupId) =>
            this.keycloakAdmin.getGroupById(groupId),
          ),
        );
        for (const group of groups) {
          const alfGroupId = this.resolveAlfrescoGroupId(group);
          await this.alfrescoService.ensureGroupExists({
            id: alfGroupId,
            displayName: group.name,
          });
          await this.alfrescoService.addGroupMember(
            alfGroupId,
            user.username,
            'PERSON',
          );
        }
      }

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

  private async trySyncAlfrescoUserUpdate(
    user: KeycloakUserRepresentation,
  ): Promise<boolean> {
    try {
      const fullName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      await this.alfrescoService.updateUser(user.username, {
        firstName: user.firstName,
        lastName: user.lastName,
        name: fullName || user.username,
        email: user.email,
        enabled: user.enabled,
        createIfMissing: user.enabled,
      });
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo sincronizar la edición del usuario "${user.username}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async trySyncAlfrescoUserPassword(
    userId: string,
    password: string,
  ): Promise<boolean> {
    try {
      const user = await this.keycloakAdmin.getUserById(userId);
      await this.alfrescoService.updateUser(user.username, {
        password,
        createIfMissing: false,
      });
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo sincronizar la contraseña del usuario "${userId}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async tryDeactivateAlfrescoUser(username: string): Promise<boolean> {
    try {
      await this.alfrescoService.deactivateUser(username);
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo dar de baja al usuario "${username}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async tryProvisionAlfrescoGroup(
    group: KeycloakGroupRepresentation,
    parentAlfrescoGroupId?: string,
  ): Promise<boolean> {
    try {
      const alfrescoGroupId = this.resolveAlfrescoGroupId(group);
      await this.alfrescoService.ensureGroupExists({
        id: alfrescoGroupId,
        displayName: group.name,
        parentGroupId: parentAlfrescoGroupId,
      });
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo crear el grupo "${group.name}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async trySyncAlfrescoGroupUpdate(
    alfrescoGroupId: string,
    displayName: string,
  ): Promise<boolean> {
    try {
      await this.alfrescoService.updateGroup(alfrescoGroupId, displayName);
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo actualizar el grupo "${alfrescoGroupId}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async tryDeleteAlfrescoGroup(
    alfrescoGroupId: string,
  ): Promise<boolean> {
    try {
      await this.alfrescoService.deleteGroup(alfrescoGroupId, true);
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo eliminar el grupo "${alfrescoGroupId}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async trySyncAlfrescoUserGroupDiff(
    user: KeycloakUserRepresentation,
    addedGroupIds: string[],
    removedGroups: KeycloakGroupRepresentation[],
  ): Promise<boolean> {
    if (addedGroupIds.length === 0 && removedGroups.length === 0) {
      return true;
    }

    try {
      if (addedGroupIds.length > 0) {
        const fullName = [user.firstName, user.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();

        await this.alfrescoService.ensureUserExists({
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          name: fullName || user.username,
          email: user.email,
          enabled: user.enabled,
        });

        const addedGroups = await Promise.all(
          addedGroupIds.map((groupId) =>
            this.keycloakAdmin.getGroupById(groupId),
          ),
        );

        for (const group of addedGroups) {
          const alfGroupId = this.resolveAlfrescoGroupId(group);
          await this.alfrescoService.ensureGroupExists({
            id: alfGroupId,
            displayName: group.name,
          });
          await this.alfrescoService.addGroupMember(
            alfGroupId,
            user.username,
            'PERSON',
          );
        }
      }

      for (const group of removedGroups) {
        const alfGroupId = this.resolveAlfrescoGroupId(group);
        await this.alfrescoService.removeGroupMember(alfGroupId, user.username);
      }

      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudieron sincronizar los grupos del usuario "${user.username}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async tryAddAlfrescoGroupMembers(
    groupId: string,
    userIds: string[],
  ): Promise<boolean> {
    try {
      const [group, users] = await Promise.all([
        this.keycloakAdmin.getGroupById(groupId),
        Promise.all(
          userIds.map((userId) => this.keycloakAdmin.getUserById(userId)),
        ),
      ]);

      const alfGroupId = this.resolveAlfrescoGroupId(group);
      await this.alfrescoService.ensureGroupExists({
        id: alfGroupId,
        displayName: group.name,
      });

      for (const user of users) {
        const fullName = [user.firstName, user.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();

        await this.alfrescoService.ensureUserExists({
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          name: fullName || user.username,
          email: user.email,
          enabled: user.enabled,
        });
        await this.alfrescoService.addGroupMember(
          alfGroupId,
          user.username,
          'PERSON',
        );
      }

      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudieron sincronizar los nuevos miembros del grupo "${groupId}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private async tryRemoveAlfrescoGroupMember(
    group: KeycloakGroupRepresentation,
    username: string,
  ): Promise<boolean> {
    try {
      const alfGroupId = this.resolveAlfrescoGroupId(group);
      await this.alfrescoService.removeGroupMember(alfGroupId, username);
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo quitar al usuario "${username}" del grupo "${group.name}" en Alfresco: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  private resolveAlfrescoGroupId(group: KeycloakGroupRepresentation): string {
    const stored = group.attributes?.[ALFRESCO_GROUP_ID_ATTR]?.[0]?.trim();
    if (stored) {
      return stored;
    }
    return this.alfrescoService.toAlfrescoGroupId(group.name);
  }

  private isAlfrescoSystemUser(username: string): boolean {
    return ALFRESCO_SYSTEM_USERS.has(username.trim().toLowerCase());
  }

  private isAlfrescoSystemGroup(groupId: string): boolean {
    const upper = groupId.trim().toUpperCase();
    return (
      upper === 'GROUP_EVERYONE' ||
      upper.startsWith('GROUP_SITE_') ||
      upper.startsWith('GROUP_ALFRESCO_') ||
      upper === 'GROUP_EMAIL_CONTRIBUTORS'
    );
  }

  private flattenKeycloakGroups(
    groups: KeycloakGroupRepresentation[],
  ): KeycloakGroupRepresentation[] {
    const flat: KeycloakGroupRepresentation[] = [];
    const visit = (items: KeycloakGroupRepresentation[]) => {
      for (const item of items) {
        flat.push(item);
        if (item.subGroups && item.subGroups.length > 0) {
          visit(item.subGroups);
        }
      }
    };
    visit(groups);
    return flat;
  }

  private mapAlfrescoImportable(
    person: AlfrescoPerson,
    keycloakByUsername: Map<string, KeycloakUserRepresentation>,
  ): AlfrescoUsuarioImportable {
    const firstName = person.firstName?.trim() ?? '';
    const lastName = person.lastName?.trim() ?? '';
    const fullName =
      person.displayName?.trim() ||
      [firstName, lastName].filter(Boolean).join(' ').trim() ||
      person.id;
    const existingKc = keycloakByUsername.get(person.id.toLowerCase());

    return {
      username: person.id,
      firstName,
      lastName,
      fullName,
      email: person.email?.trim() ?? '',
      enabled: person.enabled !== false,
      existsInKeycloak: Boolean(existingKc),
      keycloakUserId: existingKc?.id ?? null,
      isSystem: this.isAlfrescoSystemUser(person.id),
    };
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
      alfrescoGroupId: group.attributes?.[ALFRESCO_GROUP_ID_ATTR]?.[0],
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
      alfrescoGroupId: group.attributes?.[ALFRESCO_GROUP_ID_ATTR]?.[0],
      parentId: group.parentId,
      subGroupCount: subGroups.length,
      subGroups,
      realmRoles: (group.realmRoles ?? []).filter(
        (role) => !this.isSystemRole(role),
      ),
    };
  }

  // ==================== RECONCILIACIÓN KEYCLOAK ↔ ALFRESCO ====================

  async getReconciliacion(): Promise<ReconciliacionPreviewResponse> {
    const [kcUsers, kcGroupsTree, alfPeople, alfGroupsRes] = await Promise.all([
      this.keycloakAdmin.listAllUsers(100),
      this.keycloakAdmin.listGroups({ max: 200 }),
      this.alfrescoService.listAllPeople(100),
      this.alfrescoService.listGroups({ maxItems: 200 }),
    ]);

    const alfPeopleByLower = new Map<string, AlfrescoPerson>(
      alfPeople.map((person) => [person.id.toLowerCase(), person]),
    );
    const alfGroupIds = new Set<string>(
      alfGroupsRes.items.map((group) => group.id),
    );

    const userIssues: ReconciliacionUserIssue[] = [];
    for (const user of kcUsers) {
      const username = user.username?.trim();
      if (!username) continue;

      const alf = alfPeopleByLower.get(username.toLowerCase());
      const fullName =
        [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
        username;

      if (!alf) {
        userIssues.push({
          keycloakUserId: user.id,
          username,
          fullName,
          email: user.email ?? '',
          keycloakEnabled: Boolean(user.enabled),
          alfrescoEnabled: null,
          issueType: 'missing_in_alfresco',
        });
      } else if (Boolean(user.enabled) !== (alf.enabled !== false)) {
        userIssues.push({
          keycloakUserId: user.id,
          username,
          fullName,
          email: user.email ?? '',
          keycloakEnabled: Boolean(user.enabled),
          alfrescoEnabled: alf.enabled !== false,
          issueType: 'status_mismatch',
        });
      }
    }

    const flatKcGroups = this.flattenKeycloakGroupsWithParent(kcGroupsTree);
    const groupIssues: ReconciliacionGroupIssue[] = [];

    for (const item of flatKcGroups) {
      const alfGroupId = this.resolveAlfrescoGroupId(item.group);
      if (!alfGroupIds.has(alfGroupId)) {
        groupIssues.push({
          keycloakGroupId: item.group.id,
          name: item.group.name,
          path: item.group.path,
          alfrescoGroupId: alfGroupId,
          parentAlfrescoGroupId: item.parentAlfrescoGroupId,
          issueType: 'missing_in_alfresco',
        });
      }
    }

    const usersMissingInAlfresco = userIssues.filter(
      (i) => i.issueType === 'missing_in_alfresco',
    ).length;
    const usersStatusMismatch = userIssues.filter(
      (i) => i.issueType === 'status_mismatch',
    ).length;

    return {
      summary: {
        keycloakUsers: kcUsers.length,
        alfrescoUsers: alfPeople.length,
        keycloakGroups: flatKcGroups.length,
        alfrescoGroups: alfGroupsRes.items.length,
        usersMissingInAlfresco,
        usersStatusMismatch,
        groupsMissingInAlfresco: groupIssues.length,
        isInSync: userIssues.length === 0 && groupIssues.length === 0,
      },
      userIssues,
      groupIssues,
    };
  }

  async ejecutarReconciliacion(): Promise<ReconciliacionEjecutarResult> {
    const preview = await this.getReconciliacion();
    const items: ReconciliacionItemResult[] = [];
    let repairedUsers = 0;
    let repairedGroups = 0;
    let repairedMemberships = 0;
    let failedCount = 0;

    // 1. Reparar grupos faltantes en Alfresco (orden padre -> hijo)
    for (const groupIssue of preview.groupIssues) {
      try {
        await this.alfrescoService.ensureGroupExists({
          id: groupIssue.alfrescoGroupId,
          displayName: groupIssue.name,
          parentGroupId: groupIssue.parentAlfrescoGroupId,
        });
        repairedGroups += 1;
        items.push({
          kind: 'group',
          identifier: groupIssue.alfrescoGroupId,
          status: 'repaired',
          detail: `Grupo "${groupIssue.name}" aprovisionado en Alfresco.`,
        });
      } catch (error) {
        failedCount += 1;
        items.push({
          kind: 'group',
          identifier: groupIssue.alfrescoGroupId,
          status: 'failed',
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    }

    // 2. Reparar usuarios faltantes o con estado enabled distinto
    for (const userIssue of preview.userIssues) {
      try {
        if (userIssue.issueType === 'missing_in_alfresco') {
          await this.alfrescoService.ensureUserExists({
            username: userIssue.username,
            name: userIssue.fullName,
            email: userIssue.email,
            enabled: userIssue.keycloakEnabled,
          });
        } else {
          await this.alfrescoService.updateUser(userIssue.username, {
            enabled: userIssue.keycloakEnabled,
            createIfMissing: false,
          });
        }
        repairedUsers += 1;
        items.push({
          kind: 'user',
          identifier: userIssue.username,
          status: 'repaired',
          detail:
            userIssue.issueType === 'missing_in_alfresco'
              ? 'Usuario creado en Alfresco.'
              : `Estado sincronizado a enabled=${String(userIssue.keycloakEnabled)}.`,
        });

        // Re-sincronizar membresías de grupos del usuario
        const kcUserGroups = await this.keycloakAdmin
          .getUserGroups(userIssue.keycloakUserId)
          .catch(() => []);
        for (const group of kcUserGroups) {
          const alfGroupId = this.resolveAlfrescoGroupId(group);
          try {
            await this.alfrescoService.addGroupMember(
              alfGroupId,
              userIssue.username,
              'PERSON',
            );
            repairedMemberships += 1;
          } catch {
            // Ignora si el grupo aún no existía o ya era miembro
          }
        }
      } catch (error) {
        failedCount += 1;
        items.push({
          kind: 'user',
          identifier: userIssue.username,
          status: 'failed',
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return {
      repairedUsers,
      repairedGroups,
      repairedMemberships,
      failedCount,
      items,
    };
  }

  private flattenKeycloakGroupsWithParent(
    groups: KeycloakGroupRepresentation[],
    parentAlfrescoGroupId?: string,
  ): Array<{
    group: KeycloakGroupRepresentation;
    parentAlfrescoGroupId?: string;
  }> {
    const result: Array<{
      group: KeycloakGroupRepresentation;
      parentAlfrescoGroupId?: string;
    }> = [];

    for (const group of groups) {
      const currentAlfId = this.resolveAlfrescoGroupId(group);
      result.push({ group, parentAlfrescoGroupId });
      if (group.subGroups && group.subGroups.length > 0) {
        result.push(
          ...this.flattenKeycloakGroupsWithParent(group.subGroups, currentAlfId),
        );
      }
    }

    return result;
  }
}
