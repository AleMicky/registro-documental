import { z } from "zod";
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
  "PUBLICA",
  "INTERNA",
  "CONFIDENCIAL",
  "RESERVADA",
];

export const DOCUMENTO_CONFIDENCIALIDAD_LABELS: Record<
  DocumentoConfidencialidad,
  string
> = {
  PUBLICA: "Pública",
  INTERNA: "Interna",
  CONFIDENCIAL: "Confidencial",
  RESERVADA: "Reservada",
};

export const DOCUMENTO_CONFIDENCIALIDAD_VARIANTS: Record<
  DocumentoConfidencialidad,
  "default" | "secondary" | "outline" | "destructive"
> = {
  PUBLICA: "outline",
  INTERNA: "secondary",
  CONFIDENCIAL: "default",
  RESERVADA: "destructive",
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

export const uploadDocumentoSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "El título del documento es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  codigo: z.string().trim().max(80, "Máximo 80 caracteres.").optional(),
  tipoDocumental: z.string().optional(),
  area: z.string().trim().max(120, "Máximo 120 caracteres.").optional(),
  confidencialidad: z.string().optional(),
  expedienteId: z.string().optional(),
  descripcion: z.string().trim().optional(),
});

export type UploadDocumentoFormValues = z.infer<typeof uploadDocumentoSchema>;

export const uploadVersionSchema = z.object({
  comment: z.string().trim().max(500).optional(),
  majorVersion: z.boolean(),
});

export type UploadVersionFormValues = z.infer<typeof uploadVersionSchema>;

export const documentoFichaSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "El título del documento es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  codigo: z.string().trim().max(80, "Máximo 80 caracteres."),
  tipoDocumental: z.string(),
  area: z.string().trim().max(120, "Máximo 120 caracteres."),
  confidencialidad: z.string(),
  estado: z.enum(["ACTIVO", "ARCHIVADO", "ANULADO"]),
  expedienteId: z.string(),
  descripcion: z.string().trim().max(2000, "Máximo 2000 caracteres."),
});

export type DocumentoFichaFormValues = z.infer<typeof documentoFichaSchema>;

export const moveDocumentoSchema = z
  .object({
    destinationType: z.enum(["expediente", "folder"]),
    expedienteId: z.string().trim(),
    targetFolderId: z.string().trim(),
  })
  .refine(
    (data) =>
      data.destinationType === "expediente"
        ? data.expedienteId.length > 0
        : data.targetFolderId.length > 0,
    {
      message: "Seleccione un destino válido para mover el documento.",
      path: ["expedienteId"],
    },
  );

export type MoveDocumentoFormValues = z.infer<typeof moveDocumentoSchema>;

export const buscarDocumentosSchema = z.object({
  q: z.string().trim().max(200, "Máximo 200 caracteres."),
  area: z.string().trim().max(120, "Máximo 120 caracteres."),
  tipoDocumental: z.string(),
  confidencialidad: z.string(),
  estado: z.string(),
  expedienteId: z.string(),
});

export type BuscarDocumentosFormValues = z.infer<typeof buscarDocumentosSchema>;
