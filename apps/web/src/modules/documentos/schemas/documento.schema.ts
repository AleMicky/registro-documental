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
  codigoOrigen: z.string().trim().max(120, "Máximo 120 caracteres.").optional(),
  tipoDocumental: z.string(),
  especialidadCodigo: z.string().optional(),
  etapaCodigo: z.string().optional(),
  confidencialidad: z.string(),
  estado: z.string().min(1),
  expedienteId: z.string(),
  descripcion: z.string().trim().max(2000, "Máximo 2000 caracteres."),
  fechaDocumento: z.string().optional(),
  fechaNoIdentificada: z.boolean().optional(),
  responsable: z.string().trim().max(160, "Máximo 160 caracteres.").optional(),
  elaboro: z.string().trim().max(200, "Máximo 200 caracteres.").optional(),
  revisoTexto: z.string().trim().max(400, "Máximo 400 caracteres.").optional(),
  aprobo: z.string().trim().max(160, "Máximo 160 caracteres.").optional(),
  evidenciaAprobacion: z
    .string()
    .trim()
    .max(500, "Máximo 500 caracteres.")
    .optional(),
  palabrasClave: z.array(z.string()).optional(),
  proyectosRelacionadosTexto: z.string().trim().max(300).optional(),
  metadatosExtra: z.record(z.string(), z.string()).optional(),
});

export type DocumentoFichaFormValues = z.infer<typeof documentoFichaSchema>;
