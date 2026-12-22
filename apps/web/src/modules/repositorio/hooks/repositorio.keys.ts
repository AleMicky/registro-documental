export const repositorioKeys = {
  all: ["repositorio"] as const,
  sitios: (search?: string) => ["repositorio", "sitios", search ?? ""] as const,
  sitioDetalle: (siteId: string) => ["repositorio", "sitio", siteId] as const,
  children: (nodeId: string, onlyFolders = false) =>
    ["repositorio", "children", nodeId, onlyFolders] as const,
  permissions: (nodeId: string) =>
    ["repositorio", "permissions", nodeId] as const,
  folderMetadata: (nodeId: string) =>
    ["repositorio", "folder-metadata", nodeId] as const,
  folderEffectiveMetadata: (nodeId: string) =>
    ["repositorio", "folder-effective-metadata", nodeId] as const,
  autoridades: ["repositorio", "autoridades"] as const,
  papelera: (skipCount: number, maxItems: number) =>
    ["repositorio", "papelera", skipCount, maxItems] as const,
  sistemaEstado: ["repositorio", "sistema-estado"] as const,
};
