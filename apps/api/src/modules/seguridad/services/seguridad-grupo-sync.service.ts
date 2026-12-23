import {
  type KeycloakGroupRepresentation,
  type KeycloakUserRepresentation,
} from '../../../integrations/keycloak';
import { SeguridadBaseService } from './seguridad-base.service';

export class SeguridadGrupoSyncService extends SeguridadBaseService {
  async tryProvisionAlfrescoGroup(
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

  async trySyncAlfrescoGroupUpdate(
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

  async tryDeleteAlfrescoGroup(alfrescoGroupId: string): Promise<boolean> {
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

  async trySyncAlfrescoUserGroupDiff(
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

  async tryAddAlfrescoGroupMembers(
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

  async tryRemoveAlfrescoGroupMember(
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
}
