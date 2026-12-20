import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildKeycloakAdminConfig } from '../../../config';
import type { AuthenticatedRequest } from '../../auth';

@Injectable()
export class SeguridadAdminGuard implements CanActivate {
  private readonly adminRoles: string[];

  constructor(private readonly config: ConfigService) {
    this.adminRoles = buildKeycloakAdminConfig(this.config).adminRoles;
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userRoles = request.user?.roles ?? [];

    const hasAdminRole = this.adminRoles.some((role) =>
      userRoles.includes(role),
    );

    if (!hasAdminRole) {
      throw new ForbiddenException(
        `No tiene permisos suficientes para administrar seguridad. Se requiere uno de los roles: ${this.adminRoles.join(', ')}.`,
      );
    }

    return true;
  }
}
