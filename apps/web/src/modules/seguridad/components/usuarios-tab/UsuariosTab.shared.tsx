import type { SeguridadGrupo } from "@/modules/seguridad/types/grupos.types";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";

export interface UsuariosTabProps {
  currentUserId: string;
  availableRoles: SeguridadRol[];
  availableGrupos: SeguridadGrupo[];
}

export function getUserInitials(fullName: string, username: string): string {
  const cleanName = fullName.trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
}
