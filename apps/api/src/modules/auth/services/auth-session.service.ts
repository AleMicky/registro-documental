import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KeycloakAdminService } from '../../../integrations/keycloak';
import { AuthOtpInspector } from './auth-session/auth-otp-inspector';
import { AuthTokenClient } from './auth-session/auth-token-client';
import { AuthSesion } from './auth-session/auth-sesion';

@Injectable()
export class AuthSessionService {
  readonly login: AuthSesion['login'];
  readonly refresh: AuthSesion['refresh'];
  readonly logout: AuthSesion['logout'];

  constructor(
    config: ConfigService,
    @Optional() keycloakAdmin?: KeycloakAdminService,
  ) {
    const otp = new AuthOtpInspector(config, keycloakAdmin);
    const tokens = new AuthTokenClient(otp, config, keycloakAdmin);
    const sesion = new AuthSesion(tokens, config, keycloakAdmin);

    this.login = sesion.login.bind(sesion);
    this.refresh = sesion.refresh.bind(sesion);
    this.logout = sesion.logout.bind(sesion);
  }
}
