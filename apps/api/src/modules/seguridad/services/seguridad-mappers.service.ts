import { BadRequestException } from '@nestjs/common';
import { type AlfrescoPerson } from '../../../integrations/alfresco';
import {
  type KeycloakGroupRepresentation,
  type KeycloakRoleRepresentation,
  type KeycloakUserRepresentation,
} from '../../../integrations/keycloak';
import type { AlfrescoUsuarioImportable } from '../types/alfresco-sync.types';
import type {
  SeguridadGrupo,
  SeguridadGrupoResumen,
} from '../types/grupos.types';
import type { SeguridadRol } from '../types/roles.types';
import type { SeguridadUsuario } from '../types/usuarios.types';
import { SeguridadBaseService } from './seguridad-base.service';
import { ALFRESCO_GROUP_ID_ATTR } from './seguridad.constants';

export class SeguridadMappersService extends SeguridadBaseService {
  mapUsuario(user: KeycloakUserRepresentation): SeguridadUsuario {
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

  mapRol(role: KeycloakRoleRepresentation): SeguridadRol {
    return {
      id: role.id,
      name: role.name,
      description: role.description ?? '',
      composite: Boolean(role.composite),
      isSystem: this.isSystemRole(role.name),
      isProtected: this.isProtectedRole(role.name),
    };
  }

  mapGrupoResumen(group: KeycloakGroupRepresentation): SeguridadGrupoResumen {
    return {
      id: group.id,
      name: group.name,
      path: group.path,
      alfrescoGroupId: group.attributes?.[ALFRESCO_GROUP_ID_ATTR]?.[0],
    };
  }

  mapGrupo(group: KeycloakGroupRepresentation): SeguridadGrupo {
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

  async resolveRealmRolesByNames(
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

  flattenKeycloakGroups(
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

  mapAlfrescoImportable(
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
}
