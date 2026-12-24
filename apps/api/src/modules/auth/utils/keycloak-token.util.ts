import type { ConfigService } from '@nestjs/config';
import type { JWTPayload } from 'jose';
import type { AuthenticatedUser } from '../types/auth.types';

export interface KeycloakJwtPayload extends JWTPayload {
  azp?: string;
  preferred_username?: string;
  email?: string;
  name?: string;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, { roles?: string[] }>;
}

export interface KeycloakTokenPolicy {
  /** Clientes (`azp`) cuyos tokens acepta la API. */
  allowedClients: Set<string>;
  /** Clientes de `resource_access` cuyos roles cuentan para la aplicación. */
  roleClients: string[];
}

export function buildKeycloakTokenPolicy(
  config: ConfigService,
): KeycloakTokenPolicy {
  const clientId = config.get<string>(
    'KEYCLOAK_CLIENT_ID',
    'registro-documental-web',
  );
  const audience = config.get<string>('KEYCLOAK_AUDIENCE');
  const extraClients = (config.get<string>('KEYCLOAK_ALLOWED_CLIENTS') ?? '')
    .split(',')
    .map((client) => client.trim())
    .filter(Boolean);

  return {
    allowedClients: new Set([clientId, ...extraClients]),
    roleClients: Array.from(
      new Set([clientId, ...(audience ? [audience] : [])]),
    ),
  };
}

export function mapKeycloakPayloadToUser(
  payload: KeycloakJwtPayload,
  policy: KeycloakTokenPolicy,
): AuthenticatedUser {
  const realmRoles = payload.realm_access?.roles ?? [];
  const clientRoles = policy.roleClients.flatMap(
    (client) => payload.resource_access?.[client]?.roles ?? [],
  );

  return {
    sub: payload.sub ?? '',
    username: payload.preferred_username ?? '',
    email: payload.email ?? '',
    name: payload.name ?? payload.preferred_username ?? '',
    roles: Array.from(new Set([...realmRoles, ...clientRoles])),
  };
}
