import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { decodeJwt, type JWTPayload } from 'jose';
import { KeycloakAdminService } from '../../integrations/keycloak';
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

export type AuthLoginErrorCode =
  | 'TOTP_REQUIRED'
  | 'TOTP_SETUP_REQUIRED'
  | 'ACCOUNT_SETUP_REQUIRED'
  | 'INVALID_TOTP_OR_CREDENTIALS';

export interface MyTwoFactorCredential {
  id: string;
  label: string;
  createdAt: string | null;
}

export interface MyTwoFactorStatus {
  enabled: boolean;
  setupRequired: boolean;
  credentials: MyTwoFactorCredential[];
  accountConsoleUrl: string;
  adminApiAvailable: boolean;
}

export interface MyProfileResponse {
  user: AuthenticatedUser;
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  createdAt: string | null;
  groups: { id: string; name: string; path: string }[];
  twoFactor: MyTwoFactorStatus;
}

@Injectable()
export class AuthService {
  private readonly tokenEndpoint: string;
  private readonly logoutEndpoint: string;
  private readonly accountConsoleUrl: string;
  private readonly clientId: string;
  private readonly clientSecret?: string;

  constructor(
    private readonly config: ConfigService,
    @Optional() private readonly keycloakAdmin?: KeycloakAdminService,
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

    const tokenData = await this.requestLoginToken(body, {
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

  async getMyProfile(actor: AuthenticatedUser): Promise<MyProfileResponse> {
    const fallback: MyProfileResponse = {
      user: actor,
      firstName: '',
      lastName: '',
      emailVerified: false,
      createdAt: null,
      groups: [],
      twoFactor: {
        enabled: false,
        setupRequired: false,
        credentials: [],
        accountConsoleUrl: this.accountConsoleUrl,
        adminApiAvailable: false,
      },
    };

    if (!this.keycloakAdmin?.isAdminConfigured() || !actor.sub) {
      return fallback;
    }

    try {
      const [kcUser, credentials, groups] = await Promise.all([
        this.keycloakAdmin.getUserById(actor.sub),
        this.keycloakAdmin.getUserCredentials(actor.sub),
        this.keycloakAdmin.getUserGroups(actor.sub),
      ]);

      const otpCredentials: MyTwoFactorCredential[] = credentials
        .filter((cred) => cred.type.toLowerCase() === 'otp')
        .map((cred) => ({
          id: cred.id,
          label: cred.userLabel?.trim() || 'Autenticador OTP',
          createdAt:
            typeof cred.createdDate === 'number'
              ? new Date(cred.createdDate).toISOString()
              : null,
        }));

      return {
        user: {
          ...actor,
          email: kcUser.email ?? actor.email,
          name:
            [kcUser.firstName, kcUser.lastName]
              .map((part) => part?.trim())
              .filter(Boolean)
              .join(' ') || actor.name,
        },
        firstName: kcUser.firstName ?? '',
        lastName: kcUser.lastName ?? '',
        emailVerified: Boolean(kcUser.emailVerified),
        createdAt:
          typeof kcUser.createdTimestamp === 'number'
            ? new Date(kcUser.createdTimestamp).toISOString()
            : null,
        groups: groups.map((group) => ({
          id: group.id,
          name: group.name,
          path: group.path,
        })),
        twoFactor: {
          enabled: otpCredentials.length > 0,
          setupRequired: (kcUser.requiredActions ?? []).includes(
            'CONFIGURE_TOTP',
          ),
          credentials: otpCredentials,
          accountConsoleUrl: this.accountConsoleUrl,
          adminApiAvailable: true,
        },
      };
    } catch {
      return fallback;
    }
  }

  async requestMyTwoFactorSetup(
    actor: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    if (!this.keycloakAdmin?.isAdminConfigured() || !actor.sub) {
      throw new BadRequestException(
        'La gestión directa de 2FA requiere configurar Keycloak Admin API. Puedes activarlo directamente desde Keycloak Account.',
      );
    }

    const current = await this.keycloakAdmin.getUserById(actor.sub);
    const nextActions = Array.from(
      new Set([...(current.requiredActions ?? []), 'CONFIGURE_TOTP']),
    );
    await this.keycloakAdmin.setUserRequiredActions(actor.sub, nextActions);
    return this.getMyProfile(actor);
  }

  async cancelMyTwoFactorSetup(
    actor: AuthenticatedUser,
  ): Promise<MyProfileResponse> {
    if (!this.keycloakAdmin?.isAdminConfigured() || !actor.sub) {
      throw new BadRequestException(
        'La gestión directa de 2FA requiere configurar Keycloak Admin API.',
      );
    }

    const current = await this.keycloakAdmin.getUserById(actor.sub);
    const nextActions = (current.requiredActions ?? []).filter(
      (action) => action !== 'CONFIGURE_TOTP',
    );
    await this.keycloakAdmin.setUserRequiredActions(actor.sub, nextActions);
    return this.getMyProfile(actor);
  }

  async removeMyTwoFactorCredential(
    actor: AuthenticatedUser,
    credentialId: string,
  ): Promise<MyProfileResponse> {
    if (!this.keycloakAdmin?.isAdminConfigured() || !actor.sub) {
      throw new BadRequestException(
        'La gestión directa de 2FA requiere configurar Keycloak Admin API.',
      );
    }

    const credentials = await this.keycloakAdmin.getUserCredentials(actor.sub);
    const target = credentials.find(
      (cred) => cred.id === credentialId && cred.type.toLowerCase() === 'otp',
    );

    if (!target) {
      throw new NotFoundException(
        'No se encontró el dispositivo autenticador OTP en tu cuenta.',
      );
    }

    await this.keycloakAdmin.deleteUserCredential(actor.sub, target.id);
    return this.getMyProfile(actor);
  }

  private async requestLoginToken(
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
        await this.throwAccountSetupException(context.username);
      }

      if (!context.hasTotp) {
        const otpCheck = await this.inspectUserOtpState(context.username);

        if (otpCheck === 'setup_required') {
          this.throwStructuredUnauthorized(
            'TOTP_SETUP_REQUIRED',
            'Tu cuenta requiere configurar la autenticación de doble factor (2FA) en Keycloak antes de ingresar.',
            this.accountConsoleUrl,
          );
        }

        if (otpCheck === 'otp_required') {
          this.throwStructuredUnauthorized(
            'TOTP_REQUIRED',
            'Ingrese el código de verificación de 6 dígitos de su aplicación autenticadora.',
          );
        }

        throw new UnauthorizedException(
          description || 'Credenciales inválidas.',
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

  private async throwAccountSetupException(username: string): Promise<never> {
    if (this.keycloakAdmin?.isAdminConfigured()) {
      try {
        const user =
          await this.keycloakAdmin.findUserByUsernameOrEmail(username);
        const actions = user?.requiredActions ?? [];

        if (actions.includes('CONFIGURE_TOTP')) {
          this.throwStructuredUnauthorized(
            'TOTP_SETUP_REQUIRED',
            'Tu cuenta requiere configurar la autenticación de doble factor (2FA) en Keycloak antes de ingresar.',
            this.accountConsoleUrl,
          );
        }

        if (actions.length > 0) {
          this.throwStructuredUnauthorized(
            'ACCOUNT_SETUP_REQUIRED',
            'Tu cuenta tiene acciones pendientes en Keycloak (por ejemplo, actualizar contraseña o verificar correo) antes de ingresar.',
            this.accountConsoleUrl,
          );
        }
      } catch (error) {
        if (error instanceof UnauthorizedException) {
          throw error;
        }
        // Si falla la consulta administrativa, respondemos con el aviso genérico de configuración pendiente
      }
    }

    this.throwStructuredUnauthorized(
      'TOTP_SETUP_REQUIRED',
      'Tu cuenta tiene configuración pendiente en Keycloak (como activar 2FA o actualizar contraseña). Complétala en la consola de cuenta antes de ingresar.',
      this.accountConsoleUrl,
    );
  }

  private async inspectUserOtpState(
    username: string,
  ): Promise<'none' | 'otp_required' | 'setup_required'> {
    if (!this.keycloakAdmin?.isAdminConfigured()) {
      return 'none';
    }

    try {
      const user = await this.keycloakAdmin.findUserByUsernameOrEmail(username);
      if (!user || !user.enabled) {
        return 'none';
      }

      if (user.requiredActions?.includes('CONFIGURE_TOTP')) {
        return 'setup_required';
      }

      const credentials = await this.keycloakAdmin.getUserCredentials(user.id);
      const hasOtp = credentials.some(
        (cred) => cred.type.toLowerCase() === 'otp',
      );

      return hasOtp ? 'otp_required' : 'none';
    } catch {
      return 'none';
    }
  }

  private throwStructuredUnauthorized(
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
