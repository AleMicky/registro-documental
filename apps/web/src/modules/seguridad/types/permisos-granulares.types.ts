export interface PermisosFlags {
  puedeConsultar: boolean;
  puedeDescargar: boolean;
  puedeCargar: boolean;
  puedeModificar: boolean;
  puedeRevisar: boolean;
  puedeAprobar: boolean;
  puedeEliminar: boolean;
}

export interface PermisosEfectivos extends PermisosFlags {
  username: string;
  esAdmin: boolean;
  rolesKeycloak: string[];
}
