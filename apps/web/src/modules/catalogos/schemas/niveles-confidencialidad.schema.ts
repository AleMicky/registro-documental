import { z } from "zod";

export const nivelConfidencialidadSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, "El código es obligatorio.")
    .max(40, "Máximo 40 caracteres.")
    .regex(/^[A-Za-z0-9_]+$/, "Solo letras, números y guion bajo."),
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(80, "Máximo 80 caracteres."),
});

export type NivelConfidencialidadFormValues = z.infer<
  typeof nivelConfidencialidadSchema
>;
