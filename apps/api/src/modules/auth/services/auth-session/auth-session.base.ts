import { Optional, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KeycloakAdminService } from '../../../../integrations/keycloak';
import type { AuthLoginErrorCode } from '../../types/session.types';

export class AuthSessionBase {
  protected readonly tokenEndpoint: string;
  protected readonly logoutEndpoint: string;
  protected readonly accountConsoleUrl: string;
  protected readonly clientId: string;
  protected readonly clientSecret?: string;

  constructor(
    protected readonly config: ConfigService,
    @Optional() protected readonly keycloakAdmin?: KeycloakAdminService,
  ) {
    const keycloakUrl = this.config
      .getOrThrow<string>('KEYCLOAK_URL')
      .replace(/\/+$/, '');
    const realm = this.config.getOrThrow<string>('KEYCLOAK_REALM');

    this.tokenEndpoint = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/token`;
    this.logoutEndpoint = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/logout`;
    this.accountConsoleUrl = `${keycloakUrl}/realms/${encodeURIComponent(realm)}/account`;
    this.clientId = this.config.get<string>(
      'KEYCLOAK_CLIENT_ID',
      'registro-documental-web',
    );
    this.clientSecret = this.config.get<string>('KEYCLOAK_CLIENT_SECRET');
  }

  throwStructuredUnauthorized(
    code: AuthLoginErrorCode,
    message: string,
    accountSetupUrl?: string,
  ): never {
    throw new UnauthorizedException({
      statusCode: 401,
      error: 'Unauthorized',
      code,
      message,
      ...(accountSetupUrl ? { accountSetupUrl } : {}),
    });
  }
}
