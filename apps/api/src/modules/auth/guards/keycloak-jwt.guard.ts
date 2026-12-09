import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../types/auth.types';

interface KeycloakJwtPayload extends JWTPayload {
  preferred_username?: string;
  email?: string;
  name?: string;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, { roles?: string[] }>;
}

@Injectable()
export class KeycloakJwtGuard implements CanActivate {
  private readonly issuer: string;
  private readonly audience?: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly config: ConfigService) {
    const keycloakUrl = this.config
      .getOrThrow<string>('KEYCLOAK_URL')
      .replace(/\/+$/, '');
    const realm = this.config.getOrThrow<string>('KEYCLOAK_REALM');

    this.issuer = `${keycloakUrl}/realms/${realm}`;
    this.audience = this.config.get<string>('KEYCLOAK_AUDIENCE');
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

      request.user = this.mapPayloadToUser(payload);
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

  private mapPayloadToUser(payload: KeycloakJwtPayload): AuthenticatedUser {
    const realmRoles = payload.realm_access?.roles ?? [];
    const clientRoles = Object.values(payload.resource_access ?? {}).flatMap(
      (entry) => entry.roles ?? [],
    );

    return {
      sub: payload.sub ?? '',
      username: payload.preferred_username ?? '',
      email: payload.email ?? '',
      name: payload.name ?? payload.preferred_username ?? '',
      roles: Array.from(new Set([...realmRoles, ...clientRoles])),
    };
  }
}
