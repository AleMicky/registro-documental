import type { AuthenticatedUser } from '../../auth';

export interface SeguridadAccesoResponse {
  user: AuthenticatedUser;
  canManageSecurity: boolean;
  requiredAdminRoles: string[];
  usuariosGestionadosEnAd: boolean;
}
