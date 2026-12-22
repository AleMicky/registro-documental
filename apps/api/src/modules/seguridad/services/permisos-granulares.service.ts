import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlfrescoService } from '../../../integrations/alfresco';
import { KeycloakAdminService } from '../../../integrations/keycloak';
import type { AuthenticatedUser } from '../../auth';
import type {
  PermisoAccion,
  PermisosEfectivos,
} from '../dto/permisos-granulares.dto';

const DEFAULT_KEYCLOAK_PERMISSION_ROLES: Record<PermisoAccion, string> = {
  CONSULTAR: 'doc_consultar',
  DESCARGAR: 'doc_descargar',
  CARGAR: 'doc_cargar',
  MODIFICAR: 'doc_modificar',
  REVISAR: 'doc_revisar',
  APROBAR: 'doc_aprobar',
  ELIMINAR: 'doc_eliminar',
};

@Injectable()
export class PermisosGranularesService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly keycloakAdmin?: KeycloakAdminService,
  ) {}

  getRoleMapping(): Record<PermisoAccion, string> {
    return {
      CONSULTAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_CONSULTAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.CONSULTAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.CONSULTAR,
      DESCARGAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_DESCARGAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.DESCARGAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.DESCARGAR,
      CARGAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_CARGAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.CARGAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.CARGAR,
      MODIFICAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_MODIFICAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.MODIFICAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.MODIFICAR,
      REVISAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_REVISAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.REVISAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.REVISAR,
      APROBAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_APROBAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.APROBAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.APROBAR,
      ELIMINAR:
        this.configService?.get<string>(
          'KEYCLOAK_ROLE_ELIMINAR',
          DEFAULT_KEYCLOAK_PERMISSION_ROLES.ELIMINAR,
        ) ?? DEFAULT_KEYCLOAK_PERMISSION_ROLES.ELIMINAR,
    };
  }

  async resolverPermisosEfectivos(
    user: AuthenticatedUser,
  ): Promise<PermisosEfectivos> {
    const roles = user.roles ?? [];
    const esAdmin = this.alfrescoService.isAppAdmin(user);

    if (esAdmin) {
      return {
        username: user.username,
        esAdmin: true,
        rolesKeycloak: roles,
        puedeConsultar: true,
        puedeDescargar: true,
        puedeCargar: true,
        puedeModificar: true,
        puedeRevisar: true,
        puedeAprobar: true,
        puedeEliminar: true,
      };
    }

    const roleSet = new Set(roles.map((r) => r.trim().toLowerCase()));
    const map = this.getRoleMapping();
    const has = (accion: PermisoAccion) =>
      roleSet.has(map[accion].trim().toLowerCase());

    return {
      username: user.username,
      esAdmin: false,
      rolesKeycloak: roles,
      puedeConsultar: has('CONSULTAR') || has('DESCARGAR'),
      puedeDescargar: has('DESCARGAR'),
      puedeCargar: has('CARGAR'),
      puedeModificar: has('MODIFICAR'),
      puedeRevisar: has('REVISAR'),
      puedeAprobar: has('APROBAR'),
      puedeEliminar: has('ELIMINAR'),
    };
  }

  async assertPermiso(
    user: AuthenticatedUser,
    accion: PermisoAccion,
  ): Promise<void> {
    const permisos = await this.resolverPermisosEfectivos(user);
    if (permisos.esAdmin) return;

    const allowedMap: Record<PermisoAccion, boolean> = {
      CONSULTAR: permisos.puedeConsultar,
      DESCARGAR: permisos.puedeDescargar,
      CARGAR: permisos.puedeCargar,
      MODIFICAR: permisos.puedeModificar,
      REVISAR: permisos.puedeRevisar,
      APROBAR: permisos.puedeAprobar,
      ELIMINAR: permisos.puedeEliminar,
    };

    if (!allowedMap[accion]) {
      const roleName = this.getRoleMapping()[accion];
      throw new ForbiddenException(
        `No cuentas con el rol de Keycloak "${roleName}" requerido para la acción "${accion}".`,
      );
    }
  }

  async inicializarRolesEnKeycloak(): Promise<{
    creados: string[];
    existentes: string[];
  }> {
    const map = this.getRoleMapping();
    const creados: string[] = [];
    const existentes: string[] = [];

    if (!this.keycloakAdmin) {
      return { creados, existentes };
    }

    const currentRoles = await this.keycloakAdmin.listRealmRoles();
    const existingSet = new Set(
      currentRoles.map((r) => (r.name ?? '').toLowerCase()),
    );

    for (const [accion, roleName] of Object.entries(map)) {
      if (existingSet.has(roleName.toLowerCase())) {
        existentes.push(roleName);
      } else {
        await this.keycloakAdmin.createRealmRole({
          name: roleName,
          description: `Permiso granular del Repositorio Digital: ${accion}`,
        });
        creados.push(roleName);
      }
    }

    return { creados, existentes };
  }
}
