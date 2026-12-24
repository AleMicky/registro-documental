import { BadRequestException } from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import {
  fetchAllPages,
  KeycloakAdminService,
} from '../../../integrations/keycloak';
import type {
  CreateRolDto,
  ListRolesQueryDto,
  UpdateRolDto,
} from '../dto/rol.dto';
import type { SeguridadRol, SeguridadRolDetalle } from '../types/roles.types';
import { SeguridadBaseService } from './seguridad-base.service';
import { SeguridadMappersService } from './seguridad-mappers.service';

export class SeguridadRolesService extends SeguridadBaseService {
  constructor(
    keycloakAdmin: KeycloakAdminService,
    alfrescoService: AlfrescoService,
    private readonly mappers: SeguridadMappersService,
  ) {
    super(keycloakAdmin, alfrescoService);
  }

  // ==================== ROLES ====================

  async listRoles(query: ListRolesQueryDto): Promise<SeguridadRol[]> {
    const roles = await fetchAllPages((first, max) =>
      this.keycloakAdmin.listRealmRoles({ search: query.search, first, max }),
    );

    const mapped = roles.map((role) => this.mappers.mapRol(role));
    const filtered = query.includeSystem
      ? mapped
      : mapped.filter((role) => !role.isSystem);

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  async getRolDetalle(roleName: string): Promise<SeguridadRolDetalle> {
    const [role, users] = await Promise.all([
      this.keycloakAdmin.getRealmRoleByName(roleName),
      fetchAllPages((first, max) =>
        this.keycloakAdmin.getUsersInRealmRole(roleName, first, max),
      ),
    ]);

    return {
      ...this.mappers.mapRol(role),
      users: users.map((user) => this.mappers.mapUsuario(user)),
    };
  }

  async createRol(dto: CreateRolDto): Promise<SeguridadRol> {
    const created = await this.keycloakAdmin.createRealmRole({
      name: dto.name,
      description: dto.description,
    });
    return this.mappers.mapRol(created);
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
    return this.mappers.mapRol(updated);
  }

  async deleteRol(roleName: string): Promise<void> {
    if (this.isProtectedRole(roleName)) {
      throw new BadRequestException(
        `El rol "${roleName}" está protegido y no puede eliminarse.`,
      );
    }

    await this.keycloakAdmin.deleteRealmRole(roleName);
  }
}
