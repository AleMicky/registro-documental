import { z } from "zod";

export const createFormatoArchivoSchema = z.object({
  categoria: z
    .string()
    .trim()
    .min(2, "La categoría es obligatoria.")
    .max(80, "Máximo 80 caracteres."),
  extension: z
    .string()
    .trim()
    .min(2, "La extensión es obligatoria.")
    .max(20, "Máximo 20 caracteres.")
    .regex(/^\.?[A-Za-z0-9]+$/, "Extensión inválida (ej. PDF, DWG)."),
  mimeType: z.string().trim().max(150).optional(),
});

export type CreateFormatoArchivoFormValues = z.infer<
  typeof createFormatoArchivoSchema
>;
