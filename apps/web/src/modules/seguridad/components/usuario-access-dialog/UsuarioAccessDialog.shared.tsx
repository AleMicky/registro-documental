import { type UsuarioAccessFormValues } from "@/modules/seguridad/schemas/usuarios.schema";
import type { SeguridadGrupo } from "@/modules/seguridad/types/grupos.types";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";
import type { SeguridadUsuario } from "@/modules/seguridad/types/usuarios.types";

export interface UsuarioAccessDialogProps {
  usuario: SeguridadUsuario | null;
  availableRoles: SeguridadRol[];
  availableGrupos: SeguridadGrupo[];
  onClose: () => void;
}

export const DEFAULT_VALUES: UsuarioAccessFormValues = {
  roles: [],
  groupIds: [],
};
