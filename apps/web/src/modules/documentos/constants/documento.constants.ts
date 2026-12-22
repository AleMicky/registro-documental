import type {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from "../types/documento.types";

export const DOCUMENTO_ESTADOS: DocumentoEstado[] = [
  "ACTIVO",
  "ARCHIVADO",
  "ANULADO",
];

export const DOCUMENTO_ESTADO_LABELS: Record<DocumentoEstado, string> = {
  ACTIVO: "Activo",
  ARCHIVADO: "Archivado",
  ANULADO: "Anulado",
};

export const DOCUMENTO_ESTADO_VARIANTS: Record<
  DocumentoEstado,
  "default" | "secondary" | "outline" | "destructive"
> = {
  ACTIVO: "default",
  ARCHIVADO: "secondary",
  ANULADO: "destructive",
};

export const DOCUMENTO_CONFIDENCIALIDADES: DocumentoConfidencialidad[] = [
  "PUBLICO",
  "INTERNO",
  "CONFIDENCIAL",
  "RESTRINGIDO",
];

export const DOCUMENTO_CONFIDENCIALIDAD_LABELS: Record<
  DocumentoConfidencialidad,
  string
> = {
  PUBLICA: "Pública",
  INTERNA: "Interna",
  CONFIDENCIAL: "Confidencial",
  RESERVADA: "Reservada",
  PUBLICO: "Público",
  INTERNO: "Interno",
  RESTRINGIDO: "Restringido",
};

export const DOCUMENTO_CONFIDENCIALIDAD_VARIANTS: Record<
  DocumentoConfidencialidad,
  "default" | "secondary" | "outline" | "destructive"
> = {
  PUBLICA: "outline",
  INTERNA: "secondary",
  CONFIDENCIAL: "default",
  RESERVADA: "destructive",
  PUBLICO: "outline",
  INTERNO: "secondary",
  RESTRINGIDO: "destructive",
};

export const ALFRESCO_SITE_ROLE_LABELS: Record<string, string> = {
  SiteManager: "Gestor",
  SiteCollaborator: "Colaborador",
  SiteContributor: "Contribuidor",
  SiteConsumer: "Lector",
};

export function formatAlfrescoSiteRole(role?: string | null): string {
  if (!role) return "Sin rol";
  return ALFRESCO_SITE_ROLE_LABELS[role] ?? role;
}

export const TIPOS_DOCUMENTALES = [
  "RESOLUCION",
  "INFORME",
  "CONTRATO",
  "CARTA",
  "ACTA",
  "MEMORANDUM",
  "OTRO",
] as const;
