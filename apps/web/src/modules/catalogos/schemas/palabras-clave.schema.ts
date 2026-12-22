import { z } from "zod";

export const createPalabraClaveSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, "El código es obligatorio.")
    .max(40, "Máximo 40 caracteres."),
  nombreNormalizado: z
    .string()
    .trim()
    .min(2, "El término es obligatorio.")
    .max(120, "Máximo 120 caracteres."),
  categoria: z
    .string()
    .trim()
    .min(2, "La categoría es obligatoria.")
    .max(80, "Máximo 80 caracteres."),
  sinonimosTexto: z.string().trim().optional(),
});

export type CreatePalabraClaveFormValues = z.infer<
  typeof createPalabraClaveSchema
>;
