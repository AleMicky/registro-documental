import type { RepositorioAutoridadesResponse } from "@/modules/repositorio/types/autoridades.types";
import type { NodePermissionEntry } from "@/modules/repositorio/types/nodos.types";
import type { RepositorioSitioDetalle } from "@/modules/repositorio/types/sitios.types";

/** Nombres de rol de Alfresco (de nodo y de sitio) en lenguaje llano. */
const ROLE_LABELS: Record<string, string> = {
  Coordinator: "Administrar",
  Collaborator: "Colaborar",
  Contributor: "Subir documentos",
  Editor: "Editar",
  Consumer: "Ver",
  SiteManager: "Administrar",
  SiteCollaborator: "Colaborar",
  SiteContributor: "Subir documentos",
  SiteConsumer: "Ver",
};

export interface AccesoRow {
  key: string;
  nombre: string;
  isGroup: boolean;
  puede: string;
  denegado: boolean;
  origen: string;
  /** Posición en las reglas propias; las heredadas no se pueden quitar aquí. */
  localIndex?: number;
}

function roleLabel(role: string) {
  return ROLE_LABELS[role] ?? role;
}

function authorityName(
  id: string,
  autoridades: RepositorioAutoridadesResponse | undefined,
) {
  if (id === "GROUP_EVERYONE") return "Todos los usuarios";
  const group = autoridades?.groups.find((g) => g.id === id);
  if (group) return group.displayName || id;
  const user = autoridades?.users.find((u) => u.id === id);
  return user?.displayName || id;
}

// Alfresco hereda los miembros del sitio como grupos GROUP_site_<sitio>_<rol>.
const SITE_GROUP = /^GROUP_site_(.+)_(Site[A-Za-z]+)$/;

function inheritedRows(
  entry: NodePermissionEntry,
  detalle: RepositorioSitioDetalle,
  autoridades: RepositorioAutoridadesResponse | undefined,
): AccesoRow[] {
  const base = {
    puede: roleLabel(entry.name),
    denegado: entry.accessStatus === "DENIED",
  };
  const match = SITE_GROUP.exec(entry.authorityId);

  if (match && match[1].toLowerCase() === detalle.site.id.toLowerCase()) {
    const role = match[2];
    const members = [
      ...detalle.groupMembers.map((m) => ({ ...m, isGroup: true })),
      ...detalle.personMembers.map((m) => ({ ...m, isGroup: false })),
    ];
    return members
      .filter((m) => m.role === role)
      .map((m) => ({
        ...base,
        key: `sitio-${role}-${m.id}`,
        nombre: m.displayName || m.id,
        isGroup: m.isGroup,
        origen: "Todo el sitio",
      }));
  }

  return [
    {
      ...base,
      key: `heredado-${entry.authorityId}-${entry.name}`,
      nombre: authorityName(entry.authorityId, autoridades),
      isGroup: entry.authorityId.startsWith("GROUP_"),
      origen: "Heredado",
    },
  ];
}

export function buildAccesoRows({
  inherited,
  local,
  detalle,
  autoridades,
}: {
  inherited: NodePermissionEntry[];
  local: NodePermissionEntry[];
  detalle: RepositorioSitioDetalle;
  autoridades: RepositorioAutoridadesResponse | undefined;
}): AccesoRow[] {
  return [
    ...inherited.flatMap((e) => inheritedRows(e, detalle, autoridades)),
    ...local.map((e, localIndex) => ({
      key: `local-${e.authorityId}-${e.name}`,
      nombre: authorityName(e.authorityId, autoridades),
      isGroup: e.authorityId.startsWith("GROUP_"),
      puede: roleLabel(e.name),
      denegado: e.accessStatus === "DENIED",
      origen: "Esta carpeta",
      localIndex,
    })),
  ];
}
