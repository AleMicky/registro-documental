import { CanActivate, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildKeycloakAdminConfig } from '../../../config';

/** Bloquea las escrituras de usuarios y grupos cuando los administra AD. */
@Injectable()
export class DirectorioExternoGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(): boolean {
    if (buildKeycloakAdminConfig(this.config).usuariosGestionadosEnAd) {
      throw new ForbiddenException(
        'Los usuarios y grupos se administran en Active Directory. Realice el cambio allí.',
      );
    }
    return true;
  }
}
