import {
  AlfrescoService,
  type AlfrescoPerson,
} from '../../../integrations/alfresco';
import {
  fetchAllPages,
  KeycloakAdminService,
  type KeycloakGroupRepresentation,
} from '../../../integrations/keycloak';
import type { ImportAlfrescoUsersDto } from '../dto/alfresco-sync.dto';
import type {
  AlfrescoUsuarioImportable,
  AlfrescoUsuariosPreviewResponse,
  ImportAlfrescoUserItemResult,
  ImportAlfrescoUsersResult,
} from '../types/alfresco-sync.types';
import { SeguridadBaseService } from './seguridad-base.service';
import { SeguridadMappersService } from './seguridad-mappers.service';
import { ALFRESCO_GROUP_ID_ATTR } from './seguridad.constants';

export class SeguridadImportacionService extends SeguridadBaseService {
  constructor(
    keycloakAdmin: KeycloakAdminService,
    alfrescoService: AlfrescoService,
    private readonly mappers: SeguridadMappersService,
  ) {
    super(keycloakAdmin, alfrescoService);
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
      .map((person) =>
        this.mappers.mapAlfrescoImportable(person, keycloakByUsername),
      )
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
    // La importación programada no asigna contraseña inicial.
    dto: Partial<ImportAlfrescoUsersDto>,
  ): Promise<ImportAlfrescoUsersResult> {
    const resolvedRoles =
      dto.roles && dto.roles.length > 0
        ? await this.mappers.resolveRealmRolesByNames(dto.roles)
        : [];

    const syncGroups = dto.syncGroups !== false;
    const includeDisabled = dto.includeDisabled === true;
    const temporaryPassword = dto.temporaryPassword !== false;

    const [alfrescoPeople, keycloakUsers, existingGroups] = await Promise.all([
      this.alfrescoService.listAllPeople(),
      this.keycloakAdmin.listAllUsers(),
      syncGroups
        ? fetchAllPages((first, max) =>
            this.keycloakAdmin.listGroups({ first, max }),
          )
        : Promise.resolve([]),
    ]);

    const alfrescoByUsername = new Map(
      alfrescoPeople.map((person) => [person.id.toLowerCase(), person]),
    );
    const keycloakByUsername = new Map(
      keycloakUsers.map((user) => [user.username.toLowerCase(), user]),
    );

    const flatGroups = this.mappers.flattenKeycloakGroups(existingGroups);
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
}
