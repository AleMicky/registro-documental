import { ConfigService } from '@nestjs/config';
import { decodeJwt } from 'jose';
import { KeycloakAdminService } from '../../../../integrations/keycloak';
import type { LoginDto } from '../../dto/login.dto';
import type { LogoutDto } from '../../dto/logout.dto';
import type { RefreshTokenDto } from '../../dto/refresh-token.dto';
import type { AuthenticatedUser } from '../../types/auth.types';
import type { AuthSessionResponse } from '../../types/session.types';
import { AuthSessionBase } from './auth-session.base';
import { AuthTokenClient } from './auth-token-client';
import {
  KeycloakTokenResponse,
  KeycloakJwtPayload,
} from './auth-session.types';

export class AuthSesion extends AuthSessionBase {
  constructor(
    private readonly tokens: AuthTokenClient,
    config: ConfigService,
    keycloakAdmin?: KeycloakAdminService,
  ) {
    super(config, keycloakAdmin);
  }

  async login(dto: LoginDto): Promise<AuthSessionResponse> {
    const username = dto.username.trim();
    const totp = dto.totp?.trim();

    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: this.clientId,
      username,
      password: dto.password,
      scope: 'openid profile email',
    });

    if (totp) {
      body.set('totp', totp);
    }

    if (this.clientSecret) {
      body.set('client_secret', this.clientSecret);
    }

    const tokenData = await this.tokens.requestLoginToken(body, {
      username,
      hasTotp: Boolean(totp),
    });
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

    const tokenData = await this.tokens.requestToken(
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

  buildSessionResponse(tokenData: KeycloakTokenResponse): AuthSessionResponse {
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
