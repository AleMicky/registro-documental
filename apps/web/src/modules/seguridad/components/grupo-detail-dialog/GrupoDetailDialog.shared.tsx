import {
  type AddGrupoMiembrosFormValues,
  type SyncGrupoRolesFormValues,
} from "@/modules/seguridad/schemas/grupos.schema";
import type { SeguridadGrupo } from "@/modules/seguridad/types/grupos.types";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";

export interface GrupoDetailDialogProps {
  grupo: SeguridadGrupo | null;
  availableRoles: SeguridadRol[];
  onClose: () => void;
}

export const DEFAULT_MEMBERS_VALUES: AddGrupoMiembrosFormValues = {
  userIds: [],
};

export const DEFAULT_ROLES_VALUES: SyncGrupoRolesFormValues = {
  roles: [],
};
