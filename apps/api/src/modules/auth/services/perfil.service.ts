import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KeycloakAdminService } from '../../../integrations/keycloak';
import type { AuthenticatedUser } from '../types/auth.types';
import type {
  MyProfileResponse,
  MyTwoFactorCredential,
} from '../types/perfil.types';

@Injectable()
export class PerfilService {
  private readonly accountConsoleUrl: string;

  constructor(
    private readonly config: ConfigService,
    @Optional() private readonly keycloakAdmin?: KeycloakAdminService,
  ) {
    const keycloakUrl = this.config
      .getOrThrow<string>('KEYCLOAK_URL')
      .replace(/\/+$/, '');
    const realm = this.config.getOrThrow<string>('KEYCLOAK_REALM');

    this.accountConsoleUrl = `${keycloakUrl}/realms/${encodeURIComponent(realm)}/account`;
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
}
