import type { RepositorioAutoridadesResponse } from "@/modules/repositorio/types/autoridades.types";
import type { AlfrescoNodeRole } from "@/modules/repositorio/types/nodos.types";

export const NODE_ROLE_OPTIONS: Array<{
  value: AlfrescoNodeRole;
  label: string;
}> = [
  { value: "Coordinator", label: "Coordinador (Control total)" },
  { value: "Collaborator", label: "Colaborador (Editar y colaborar)" },
  { value: "Contributor", label: "Contribuidor (Subir documentos)" },
  { value: "Editor", label: "Editor (Solo edición)" },
  { value: "Consumer", label: "Lector (Solo lectura)" },
];

export interface SitioFolderAclCardProps {
  nodeId: string;
  folderLabel: string;
  autoridades: RepositorioAutoridadesResponse | undefined;
}
