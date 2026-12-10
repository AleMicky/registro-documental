import { z } from "zod";
import type { DocumentoEstado } from "../types/documento.types";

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
  expedienteId: z.string().optional(),
  descripcion: z.string().trim().optional(),
});

export type UploadDocumentoFormValues = z.infer<typeof uploadDocumentoSchema>;

export const uploadVersionSchema = z.object({
  comment: z.string().trim().max(500).optional(),
  majorVersion: z.boolean(),
});

export type UploadVersionFormValues = z.infer<typeof uploadVersionSchema>;
