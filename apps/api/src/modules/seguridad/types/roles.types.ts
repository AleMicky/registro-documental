import type { SeguridadUsuario } from './usuarios.types';

export interface SeguridadRol {
  id: string;
  name: string;
  description: string;
  composite: boolean;
  isSystem: boolean;
  isProtected: boolean;
}

export interface SeguridadRolDetalle extends SeguridadRol {
  users: SeguridadUsuario[];
}
