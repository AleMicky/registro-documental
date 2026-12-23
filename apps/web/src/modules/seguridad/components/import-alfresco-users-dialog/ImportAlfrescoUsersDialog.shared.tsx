import { type ImportAlfrescoUsersFormValues } from "@/modules/seguridad/schemas/alfresco-sync.schema";
import type { ImportAlfrescoUsersResult } from "@/modules/seguridad/types/alfresco-sync.types";
import type { SeguridadRol } from "@/modules/seguridad/types/roles.types";

export interface ImportAlfrescoUsersDialogProps {
  open: boolean;
  availableRoles: SeguridadRol[];
  onOpenChange: (open: boolean) => void;
  onImported?: (result: ImportAlfrescoUsersResult) => void;
}

export const DEFAULT_VALUES: ImportAlfrescoUsersFormValues = {
  usernames: [],
  defaultPassword: "",
  temporaryPassword: true,
  syncGroups: true,
  roles: [],
};
