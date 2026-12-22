export type PermisoAccion =
  | 'CONSULTAR'
  | 'DESCARGAR'
  | 'CARGAR'
  | 'MODIFICAR'
  | 'REVISAR'
  | 'APROBAR'
  | 'ELIMINAR';

export interface PermisosEfectivos {
  username: string;
  esAdmin: boolean;
  rolesKeycloak: string[];
  puedeConsultar: boolean;
  puedeDescargar: boolean;
  puedeCargar: boolean;
  puedeModificar: boolean;
  puedeRevisar: boolean;
  puedeAprobar: boolean;
  puedeEliminar: boolean;
}
