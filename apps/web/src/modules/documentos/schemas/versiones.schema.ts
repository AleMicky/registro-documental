import { z } from "zod";

export const uploadVersionSchema = z.object({
  comment: z.string().trim().max(500).optional(),
  majorVersion: z.boolean(),
});

export type UploadVersionFormValues = z.infer<typeof uploadVersionSchema>;

export const restaurarVersionSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(1, "Indique el motivo de la restauración.")
    .max(500, "Máximo 500 caracteres."),
});

export type RestaurarVersionFormValues = z.infer<typeof restaurarVersionSchema>;
