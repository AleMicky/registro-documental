import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { AuthenticatedRequest } from '../types/auth.types';
import {
  buildKeycloakTokenPolicy,
  mapKeycloakPayloadToUser,
  type KeycloakJwtPayload,
  type KeycloakTokenPolicy,
} from '../utils/keycloak-token.util';

@Injectable()
export class KeycloakJwtGuard implements CanActivate {
  private readonly issuer: string;
  private readonly audience?: string;
  private readonly policy: KeycloakTokenPolicy;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly config: ConfigService) {
    const keycloakUrl = this.config
      .getOrThrow<string>('KEYCLOAK_URL')
      .replace(/\/+$/, '');
    const realm = this.config.getOrThrow<string>('KEYCLOAK_REALM');

    this.issuer = `${keycloakUrl}/realms/${realm}`;
    this.audience = this.config.get<string>('KEYCLOAK_AUDIENCE');
    this.policy = buildKeycloakTokenPolicy(this.config);
    this.jwks = createRemoteJWKSet(
      new URL(`${this.issuer}/protocol/openid-connect/certs`),
    );
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException('Token de autenticación requerido.');
    }

    try {
      const { payload } = await jwtVerify<KeycloakJwtPayload>(
        token,
        this.jwks,
        {
          issuer: this.issuer,
          ...(this.audience ? { audience: this.audience } : {}),
        },
      );

      if (!payload.azp || !this.policy.allowedClients.has(payload.azp)) {
        throw new UnauthorizedException();
      }

      request.user = mapKeycloakPayloadToUser(payload, this.policy);
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado.');
    }
  }

  private extractBearerToken(request: AuthenticatedRequest): string | null {
    const authorization = request.headers.authorization;
    if (!authorization) return null;

    const [scheme, token] = authorization.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return null;
    }

    return token;
  }
}
