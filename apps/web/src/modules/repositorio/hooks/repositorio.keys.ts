export const repositorioKeys = {
  all: ["repositorio"] as const,
  sitios: (search?: string) => ["repositorio", "sitios", search ?? ""] as const,
  sitioDetalle: (siteId: string) => ["repositorio", "sitio", siteId] as const,
  sitioConfig: (siteId: string) =>
    ["repositorio", "sitio-config", siteId] as const,
  sitioCorrelativos: (siteId: string) =>
    ["repositorio", "sitio-correlativos", siteId] as const,
  children: (nodeId: string, onlyFolders = false) =>
    ["repositorio", "children", nodeId, onlyFolders] as const,
  nodeDetail: (nodeId: string) => ["repositorio", "node", nodeId] as const,
  nodeVersions: (nodeId: string) =>
    ["repositorio", "node-versions", nodeId] as const,
  nodeRenditions: (nodeId: string) =>
    ["repositorio", "node-renditions", nodeId] as const,
  nodeTags: (nodeId: string) => ["repositorio", "node-tags", nodeId] as const,
  tags: (skipCount = 0, maxItems = 100) =>
    ["repositorio", "tags", skipCount, maxItems] as const,
  nodeComments: (nodeId: string) =>
    ["repositorio", "node-comments", nodeId] as const,
  permissions: (nodeId: string) =>
    ["repositorio", "permissions", nodeId] as const,
  folderMetadata: (nodeId: string) =>
    ["repositorio", "folder-metadata", nodeId] as const,
  folderEffectiveMetadata: (nodeId: string) =>
    ["repositorio", "folder-effective-metadata", nodeId] as const,
  busquedaAfts: (query: string, skipCount: number, maxItems: number) =>
    ["repositorio", "busqueda-afts", query, skipCount, maxItems] as const,
  enlacesCompartidos: (skipCount = 0, maxItems = 50) =>
    ["repositorio", "enlaces-compartidos", skipCount, maxItems] as const,
  cmmModels: ["repositorio", "cmm-models"] as const,
  cmmModelDetail: (name: string) =>
    ["repositorio", "cmm-model", name] as const,
  dictionaryTypes: ["repositorio", "dictionary-types"] as const,
  dictionaryAspects: ["repositorio", "dictionary-aspects"] as const,
  auditApps: ["repositorio", "audit-apps"] as const,
  auditEntries: (appId: string, skipCount: number, maxItems: number) =>
    ["repositorio", "audit-entries", appId, skipCount, maxItems] as const,
  autoridades: ["repositorio", "autoridades"] as const,
  papelera: (skipCount: number, maxItems: number) =>
    ["repositorio", "papelera", skipCount, maxItems] as const,
  sistemaEstado: ["repositorio", "sistema-estado"] as const,
};
