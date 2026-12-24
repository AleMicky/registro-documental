import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import {
  buildKeycloakTokenPolicy,
  mapKeycloakPayloadToUser,
} from './keycloak-token.util';

function makeConfig(values: Record<string, string>): ConfigService {
  return {
    get: (key: string, fallback?: string) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

describe('política de tokens de Keycloak', () => {
  it('acepta el cliente propio y los adicionales configurados', () => {
    const policy = buildKeycloakTokenPolicy(
      makeConfig({
        KEYCLOAK_CLIENT_ID: 'web',
        KEYCLOAK_ALLOWED_CLIENTS: 'integrador, movil',
      }),
    );

    expect([...policy.allowedClients]).toEqual(['web', 'integrador', 'movil']);
  });

  it('ignora los roles definidos en otros clientes', () => {
    const policy = buildKeycloakTokenPolicy(
      makeConfig({ KEYCLOAK_CLIENT_ID: 'web' }),
    );

    const user = mapKeycloakPayloadToUser(
      {
        realm_access: { roles: ['registro_operador'] },
        resource_access: {
          web: { roles: ['registro_reservado'] },
          'otra-app': { roles: ['registro_admin'] },
        },
      },
      policy,
    );

    expect(user.roles).toEqual(['registro_operador', 'registro_reservado']);
  });
});
