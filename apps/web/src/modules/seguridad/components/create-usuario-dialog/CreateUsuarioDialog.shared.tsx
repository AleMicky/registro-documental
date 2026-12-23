import { type CreateUsuarioFormValues } from "@/modules/seguridad/schemas/usuarios.schema";
import type { SeguridadGrupo } from "@/modules/seguridad/types/grupos.types";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";
import type { CreateUsuarioPayload } from "@/modules/seguridad/types/usuarios.types";

export interface CreateUsuarioDialogProps {
  open: boolean;
  isSubmitting: boolean;
  availableRoles: SeguridadRol[];
  availableGrupos: SeguridadGrupo[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateUsuarioPayload) => void;
}

export const DEFAULT_VALUES: CreateUsuarioFormValues = {
  username: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  temporaryPassword: false,
  enabled: true,
  syncAlfresco: true,
  roles: [],
  groupIds: [],
};
