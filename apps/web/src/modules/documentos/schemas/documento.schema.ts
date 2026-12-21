import { z } from "zod";

export const uploadDocumentoSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "El título del documento es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  codigo: z.string().trim().max(80, "Máximo 80 caracteres.").optional(),
  tipoDocumental: z.string().optional(),
  confidencialidad: z.string().optional(),
  expedienteId: z.string().optional(),
  descripcion: z.string().trim().optional(),
});

export type UploadDocumentoFormValues = z.infer<typeof uploadDocumentoSchema>;

export const documentoFichaSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "El título del documento es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  codigo: z.string().trim().max(80, "Máximo 80 caracteres."),
  tipoDocumental: z.string(),
  confidencialidad: z.string(),
  estado: z.enum(["ACTIVO", "ARCHIVADO", "ANULADO"]),
  expedienteId: z.string(),
  descripcion: z.string().trim().max(2000, "Máximo 2000 caracteres."),
});

export type DocumentoFichaFormValues = z.infer<typeof documentoFichaSchema>;
