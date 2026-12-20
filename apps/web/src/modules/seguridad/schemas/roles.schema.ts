import { z } from "zod";

export const createRolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del rol debe tener al menos 2 caracteres.")
    .max(100, "Máximo 100 caracteres.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Solo se permiten letras, números, puntos, guiones y guiones bajos.",
    ),
  description: z.string().trim().max(255, "Máximo 255 caracteres."),
});

export type CreateRolFormValues = z.infer<typeof createRolSchema>;

export const updateRolSchema = z.object({
  description: z.string().trim().max(255, "Máximo 255 caracteres."),
});

export type UpdateRolFormValues = z.infer<typeof updateRolSchema>;
