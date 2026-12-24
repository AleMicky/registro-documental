import { BadRequestException } from '@nestjs/common';
import {
  fetchAllPages,
  type KeycloakGroupRepresentation,
  type KeycloakRoleRepresentation,
} from '../../../integrations/keycloak';
import { SeguridadBaseService } from './seguridad-base.service';

export interface CambioDeAcceso {
  /** Roles directos que quedarán asignados al actor. */
  directRoles?: KeycloakRoleRepresentation[];
  /** Grupos a los que quedará perteneciendo el actor. */
  groupIds?: string[];
  /** Roles que quedarán asignados a un grupo. */
  groupRoles?: { groupId: string; roles: KeycloakRoleRepresentation[] };
  /** Grupo que se eliminará junto con sus subgrupos. */
  deletedGroupId?: string;
}

/** Impide que un administrador se quite a sí mismo el último rol administrativo. */
export class SeguridadAutoProteccionService extends SeguridadBaseService {
  async assertConservaAdmin(
    actorId: string,
    cambio: CambioDeAcceso,
  ): Promise<void> {
    const [directRoles, userGroups, tree] = await Promise.all([
      this.keycloakAdmin.getUserRealmRoles(actorId),
      this.keycloakAdmin.getUserGroups(actorId),
      fetchAllPages((first, max) =>
        this.keycloakAdmin.listGroups({ first, max }),
      ),
    ]);
    const parents = this.mapParents(tree);
    const currentIds = userGroups.map((group) => group.id);

    const before = await this.hasAdminRole(
      directRoles,
      this.withAncestors(currentIds, parents),
    );
    if (!before) return;

    let nextIds = this.withAncestors(cambio.groupIds ?? currentIds, parents);
    if (cambio.deletedGroupId) {
      const survivors = (cambio.groupIds ?? currentIds).filter(
        (id) =>
          !this.withAncestors([id], parents).includes(cambio.deletedGroupId!),
      );
      nextIds = this.withAncestors(survivors, parents);
    }

    const after = await this.hasAdminRole(
      cambio.directRoles ?? directRoles,
      nextIds,
      cambio.groupRoles,
    );

    if (!after) {
      throw new BadRequestException(
        'No puede quitarse a sí mismo el último rol de administrador. Pida a otro administrador que haga este cambio.',
      );
    }
  }

  private mapParents(
    groups: KeycloakGroupRepresentation[],
    parentId?: string,
    parents = new Map<string, string>(),
  ): Map<string, string> {
    for (const group of groups) {
      if (parentId) parents.set(group.id, parentId);
      this.mapParents(group.subGroups ?? [], group.id, parents);
    }
    return parents;
  }

  private withAncestors(
    groupIds: string[],
    parents: Map<string, string>,
  ): string[] {
    const all = new Set<string>();
    for (const groupId of groupIds) {
      let current: string | undefined = groupId;
      while (current && !all.has(current)) {
        all.add(current);
        current = parents.get(current);
      }
    }
    return [...all];
  }

  private async hasAdminRole(
    directRoles: KeycloakRoleRepresentation[],
    groupIds: string[],
    override?: CambioDeAcceso['groupRoles'],
  ): Promise<boolean> {
    const groupRoles = await Promise.all(
      groupIds.map((groupId) =>
        override?.groupId === groupId
          ? Promise.resolve(override.roles)
          : this.keycloakAdmin.getGroupRealmRoles(groupId),
      ),
    );

    return this.grantsAdmin([...directRoles, ...groupRoles.flat()]);
  }

  /** Considera también los roles compuestos que incluyen un rol administrativo. */
  private async grantsAdmin(
    roles: KeycloakRoleRepresentation[],
    visited = new Set<string>(),
  ): Promise<boolean> {
    const adminRoles = this.keycloakAdmin.getConfig().adminRoles;
    if (roles.some((role) => adminRoles.includes(role.name))) return true;

    for (const role of roles) {
      if (!role.composite || visited.has(role.name)) continue;
      visited.add(role.name);
      const children = await this.keycloakAdmin.getRealmRoleComposites(
        role.name,
      );
      if (await this.grantsAdmin(children, visited)) return true;
    }

    return false;
  }
}
