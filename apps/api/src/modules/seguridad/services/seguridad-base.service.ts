import { Logger } from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import {
  KeycloakAdminService,
  type KeycloakGroupRepresentation,
} from '../../../integrations/keycloak';
import {
  SYSTEM_ROLES,
  ALFRESCO_SYSTEM_USERS,
  ALFRESCO_GROUP_ID_ATTR,
} from './seguridad.constants';

export class SeguridadBaseService {
  protected readonly logger = new Logger('SeguridadService');

  constructor(
    protected readonly keycloakAdmin: KeycloakAdminService,
    protected readonly alfrescoService: AlfrescoService,
  ) {}

  // ==================== HELPERS ====================

  isSystemRole(roleName: string): boolean {
    return SYSTEM_ROLES.has(roleName) || roleName.startsWith('default-roles-');
  }

  isProtectedRole(roleName: string): boolean {
    const adminRoles = this.keycloakAdmin.getConfig().adminRoles;
    return this.isSystemRole(roleName) || adminRoles.includes(roleName);
  }

  resolveAlfrescoGroupId(group: KeycloakGroupRepresentation): string {
    const stored = group.attributes?.[ALFRESCO_GROUP_ID_ATTR]?.[0]?.trim();
    if (stored) {
      return stored;
    }
    return this.alfrescoService.toAlfrescoGroupId(group.name);
  }

  isAlfrescoSystemUser(username: string): boolean {
    return ALFRESCO_SYSTEM_USERS.has(username.trim().toLowerCase());
  }

  isAlfrescoSystemGroup(groupId: string): boolean {
    const upper = groupId.trim().toUpperCase();
    return (
      upper === 'GROUP_EVERYONE' ||
      upper.startsWith('GROUP_SITE_') ||
      upper.startsWith('GROUP_ALFRESCO_') ||
      upper === 'GROUP_EMAIL_CONTRIBUTORS'
    );
  }
}
