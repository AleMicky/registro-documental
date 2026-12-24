import type { ConfigService } from '@nestjs/config';

export interface KeycloakAdminConfig {
  baseUrl: string;
  realm: string;
  adminClientId: string;
  adminClientSecret: string;
  timeoutMs: number;
  adminRoles: string[];
  /** Usuarios y grupos federados desde AD: la aplicación no los modifica. */
  usuariosGestionadosEnAd: boolean;
}

export function buildKeycloakAdminConfig(
  config: ConfigService,
): KeycloakAdminConfig {
  const baseUrl = config
    .get<string>('KEYCLOAK_URL', 'http://localhost:8080')
    .replace(/\/+$/, '');

  const realm = config.get<string>('KEYCLOAK_REALM', 'ende-andina').trim();

  const adminClientId = config
    .get<string>(
      'KEYCLOAK_ADMIN_CLIENT_ID',
      config.get<string>('KEYCLOAK_CLIENT_ID', 'registro-documental-web'),
    )
    .trim();

  const adminClientSecret = config
    .get<string>(
      'KEYCLOAK_ADMIN_CLIENT_SECRET',
      config.get<string>('KEYCLOAK_CLIENT_SECRET', ''),
    )
    .trim();

  const rawTimeout = Number(
    config.get<string>('KEYCLOAK_ADMIN_TIMEOUT_MS', '15000'),
  );
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : 15000;

  const rawRoles = config.get<string>(
    'SEGURIDAD_ADMIN_ROLES',
    'registro_admin',
  );
  const adminRoles = rawRoles
    .split(',')
    .map((role) => role.trim())
    .filter(Boolean);

  return {
    baseUrl,
    realm,
    adminClientId,
    adminClientSecret,
    timeoutMs,
    adminRoles: adminRoles.length > 0 ? adminRoles : ['registro_admin'],
    usuariosGestionadosEnAd:
      config.get<string>('USUARIOS_GESTIONADOS_EN_AD') === 'true',
  };
}
