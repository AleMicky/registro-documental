export interface KeycloakHealthStatus {
  status: "up" | "down";
  url: string;
  realm: string;
  message: string;
}

export interface SeguridadAccesoResponse {
  user: {
    sub: string;
    username: string;
    email: string;
    name: string;
    roles: string[];
  };
  canManageSecurity: boolean;
  requiredAdminRoles: string[];
  usuariosGestionadosEnAd: boolean;
}
