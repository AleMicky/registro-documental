import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { decodeJwt, type JWTPayload } from 'jose';
import type { LoginDto, LogoutDto, RefreshTokenDto } from './dto/auth.dto';
import type { AuthenticatedUser } from './types/auth.types';

interface KeycloakTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
}

interface KeycloakErrorResponse {
  error?: string;
  error_description?: string;
}

interface KeycloakJwtPayload extends JWTPayload {
  preferred_username?: string;
  email?: string;
  name?: string;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, { roles?: string[] }>;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  private readonly tokenEndpoint: string;
  private readonly logoutEndpoint: string;
  private readonly clientId: string;
  private readonly clientSecret?: string;

  constructor(private readonly config: ConfigService) {
    const keycloakUrl = this.config
      .getOrThrow<string>('KEYCLOAK_URL')
      .replace(/\/+$/, '');
    const realm = this.config.getOrThrow<string>('KEYCLOAK_REALM');

    this.tokenEndpoint = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/token`;
    this.logoutEndpoint = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/logout`;
    this.clientId = this.config.get<string>(
      'KEYCLOAK_CLIENT_ID',
      'registro-documental-web',
    );
    this.clientSecret = this.config.get<string>('KEYCLOAK_CLIENT_SECRET');
  }

  async login(dto: LoginDto): Promise<AuthSessionResponse> {
    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: this.clientId,
      username: dto.username.trim(),
      password: dto.password,
      scope: 'openid profile email',
    });

    if (this.clientSecret) {
      body.set('client_secret', this.clientSecret);
    }

    const tokenData = await this.requestToken(body, 'Credenciales inválidas.');
    return this.buildSessionResponse(tokenData);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthSessionResponse> {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: this.clientId,
      refresh_token: dto.refreshToken,
    });

    if (this.clientSecret) {
      body.set('client_secret', this.clientSecret);
    }

    const tokenData = await this.requestToken(
      body,
      'Sesión expirada. Vuelva a iniciar sesión.',
    );
    return this.buildSessionResponse(tokenData);
  }

  async logout(dto: LogoutDto): Promise<{ ok: boolean }> {
    const body = new URLSearchParams({
      client_id: this.clientId,
      refresh_token: dto.refreshToken,
    });

    if (this.clientSecret) {
      body.set('client_secret', this.clientSecret);
    }

    try {
      await fetch(this.logoutEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });
    } catch {
      // Si Keycloak no responde al cerrar sesión, el cliente igual limpia su sesión local
    }

    return { ok: true };
  }

  private async requestToken(
    body: URLSearchParams,
    unauthorizedMessage: string,
  ): Promise<KeycloakTokenResponse> {
    let response: Response;

    try {
      response = await fetch(this.tokenEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });
    } catch {
      throw new InternalServerErrorException(
        'No se pudo conectar con el servidor de autenticación (Keycloak).',
      );
    }

    if (!response.ok) {
      const errorData = (await response
        .json()
        .catch(() => ({}))) as KeycloakErrorResponse;

      if (response.status === 400 || response.status === 401) {
        throw new UnauthorizedException(
          errorData.error_description || unauthorizedMessage,
        );
      }

      throw new InternalServerErrorException(
        errorData.error_description ||
          'Error al autenticar con el servidor Keycloak.',
      );
    }

    return (await response.json()) as KeycloakTokenResponse;
  }

  private buildSessionResponse(
    tokenData: KeycloakTokenResponse,
  ): AuthSessionResponse {
    const payload = decodeJwt<KeycloakJwtPayload>(tokenData.access_token);
    const realmRoles = payload.realm_access?.roles ?? [];
    const clientRoles = Object.values(payload.resource_access ?? {}).flatMap(
      (entry) => entry.roles ?? [],
    );

    const user: AuthenticatedUser = {
      sub: payload.sub ?? '',
      username: payload.preferred_username ?? '',
      email: payload.email ?? '',
      name: payload.name ?? payload.preferred_username ?? '',
      roles: Array.from(new Set([...realmRoles, ...clientRoles])),
    };

    return {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresIn: tokenData.expires_in,
      refreshExpiresIn: tokenData.refresh_expires_in,
      user,
    };
  }
}
