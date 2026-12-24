import {
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KeycloakAdminService } from '../../../../integrations/keycloak';
import { AuthSessionBase } from './auth-session.base';
import { AuthOtpInspector } from './auth-otp-inspector';
import {
  KeycloakTokenResponse,
  KeycloakErrorResponse,
} from './auth-session.types';

export class AuthTokenClient extends AuthSessionBase {
  constructor(
    private readonly otp: AuthOtpInspector,
    config: ConfigService,
    keycloakAdmin?: KeycloakAdminService,
  ) {
    super(config, keycloakAdmin);
  }

  async requestLoginToken(
    body: URLSearchParams,
    context: { username: string; hasTotp: boolean },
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

    if (response.ok) {
      return (await response.json()) as KeycloakTokenResponse;
    }

    const errorData = (await response
      .json()
      .catch(() => ({}))) as KeycloakErrorResponse;
    const description = errorData.error_description ?? '';
    const normalizedDescription = description.toLowerCase();

    if (response.status === 400 || response.status === 401) {
      if (normalizedDescription.includes('account is not fully set up')) {
        await this.otp.throwAccountSetupException(context.username);
      }

      // Keycloak responde igual ante contraseña errónea o código 2FA faltante.
      // No consultar la cuenta aquí: revelaría qué usuarios existen y usan 2FA.
      if (!context.hasTotp) {
        throw new UnauthorizedException(
          'Credenciales inválidas. Si tu cuenta usa verificación en dos pasos, ingresa también tu código 2FA.',
        );
      }

      this.throwStructuredUnauthorized(
        'INVALID_TOTP_OR_CREDENTIALS',
        'Código de verificación 2FA o credenciales inválidas. Verifica el código de tu aplicación autenticadora e intenta nuevamente.',
      );
    }

    throw new InternalServerErrorException(
      description || 'Error al autenticar con el servidor Keycloak.',
    );
  }

  async requestToken(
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
}
