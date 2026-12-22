import { z } from "zod";

export const createEspecialidadSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres.")
    .max(20, "Máximo 20 caracteres.")
    .regex(/^[A-Za-z0-9_-]+$/, "Solo alfanuméricos, guiones o guion bajo."),
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre es obligatorio.")
    .max(120, "Máximo 120 caracteres."),
  descripcion: z.string().trim().max(300).optional(),
});

export type CreateEspecialidadFormValues = z.infer<
  typeof createEspecialidadSchema
>;
