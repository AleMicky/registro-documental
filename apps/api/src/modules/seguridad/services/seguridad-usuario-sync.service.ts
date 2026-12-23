import { type KeycloakUserRepresentation } from '../../../integrations/keycloak';
import { SeguridadBaseService } from './seguridad-base.service';

export class SeguridadUsuarioSyncService extends SeguridadBaseService {
  async tryProvisionAlfrescoUser(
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

  async trySyncAlfrescoUserUpdate(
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

  async trySyncAlfrescoUserPassword(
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

  async tryDeactivateAlfrescoUser(username: string): Promise<boolean> {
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
}
