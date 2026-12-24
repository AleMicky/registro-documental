import { type KeycloakHealthStatus } from '../../../integrations/keycloak';
import type { AuthenticatedUser } from '../../auth';
import type { ResetTwoFactorDto } from '../dto/usuario.dto';
import type { SeguridadAccesoResponse } from '../types/acceso.types';
import type {
  ResetUsuarioTwoFactorResult,
  SeguridadUsuarioTwoFactorStatus,
} from '../types/usuarios.types';
import { SeguridadBaseService } from './seguridad-base.service';

export class SeguridadTwoFactorService extends SeguridadBaseService {
  getMiAcceso(user: AuthenticatedUser): SeguridadAccesoResponse {
    const { adminRoles: requiredAdminRoles, usuariosGestionadosEnAd } =
      this.keycloakAdmin.getConfig();
    const canManageSecurity = requiredAdminRoles.some((role) =>
      user.roles.includes(role),
    );

    return {
      user,
      canManageSecurity,
      requiredAdminRoles,
      usuariosGestionadosEnAd: Boolean(usuariosGestionadosEnAd),
    };
  }

  checkHealth(): Promise<KeycloakHealthStatus> {
    return this.keycloakAdmin.checkHealth();
  }

  async getMiTwoFactorStatus(
    actor: AuthenticatedUser,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const accountConsoleUrl = this.keycloakAdmin.getAccountConsoleUrl();
    if (!this.keycloakAdmin.isAdminConfigured() || !actor.sub) {
      return {
        userId: actor.sub,
        username: actor.username,
        enabled: false,
        setupRequired: false,
        credentials: [],
        accountConsoleUrl,
        adminApiAvailable: false,
      };
    }

    try {
      return await this.getUsuarioTwoFactorStatus(actor.sub);
    } catch (error) {
      this.logger.warn(
        `No se pudo consultar el estado 2FA del usuario ${actor.username}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return {
        userId: actor.sub,
        username: actor.username,
        enabled: false,
        setupRequired: false,
        credentials: [],
        accountConsoleUrl,
        adminApiAvailable: false,
      };
    }
  }

  async getUsuarioTwoFactorStatus(
    userId: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const [user, credentials] = await Promise.all([
      this.keycloakAdmin.getUserById(userId),
      this.keycloakAdmin.getUserCredentials(userId),
    ]);

    const otpCredentials = credentials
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
      userId: user.id,
      username: user.username,
      enabled: otpCredentials.length > 0,
      setupRequired: (user.requiredActions ?? []).includes('CONFIGURE_TOTP'),
      credentials: otpCredentials,
      accountConsoleUrl: this.keycloakAdmin.getAccountConsoleUrl(),
      adminApiAvailable: true,
    };
  }

  async requireUsuarioTwoFactor(
    userId: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const current = await this.keycloakAdmin.getUserById(userId);
    const nextActions = Array.from(
      new Set([...(current.requiredActions ?? []), 'CONFIGURE_TOTP']),
    );
    await this.keycloakAdmin.setUserRequiredActions(userId, nextActions);
    return this.getUsuarioTwoFactorStatus(userId);
  }

  async clearRequireUsuarioTwoFactor(
    userId: string,
  ): Promise<SeguridadUsuarioTwoFactorStatus> {
    const current = await this.keycloakAdmin.getUserById(userId);
    const nextActions = (current.requiredActions ?? []).filter(
      (action) => action !== 'CONFIGURE_TOTP',
    );
    await this.keycloakAdmin.setUserRequiredActions(userId, nextActions);
    return this.getUsuarioTwoFactorStatus(userId);
  }

  async resetUsuarioTwoFactor(
    userId: string,
    dto: ResetTwoFactorDto = {},
  ): Promise<ResetUsuarioTwoFactorResult> {
    const [current, credentials] = await Promise.all([
      this.keycloakAdmin.getUserById(userId),
      this.keycloakAdmin.getUserCredentials(userId),
    ]);

    const otpCredentials = credentials.filter(
      (cred) => cred.type.toLowerCase() === 'otp',
    );

    for (const credential of otpCredentials) {
      await this.keycloakAdmin.deleteUserCredential(userId, credential.id);
    }

    if (dto.requireSetup) {
      const nextActions = Array.from(
        new Set([...(current.requiredActions ?? []), 'CONFIGURE_TOTP']),
      );
      await this.keycloakAdmin.setUserRequiredActions(userId, nextActions);
    }

    const status = await this.getUsuarioTwoFactorStatus(userId);
    return {
      removedCount: otpCredentials.length,
      status,
    };
  }
}
