import { UnauthorizedException } from '@nestjs/common';
import { AuthSessionBase } from './auth-session.base';

export class AuthOtpInspector extends AuthSessionBase {
  async inspectUserOtpState(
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

  async throwAccountSetupException(username: string): Promise<never> {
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
}
