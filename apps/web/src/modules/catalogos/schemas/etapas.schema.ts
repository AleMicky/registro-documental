import { z } from "zod";

export const createEtapaSchema = z.object({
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
});

export type CreateEtapaFormValues = z.infer<typeof createEtapaSchema>;
