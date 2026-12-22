import { z } from "zod";

export const moveOrCopyNodeSchema = z.object({
  targetParentId: z
    .string()
    .trim()
    .min(1, "Debe indicar el ID de la carpeta destino."),
  name: z
    .string()
    .trim()
    .max(200, "Máximo 200 caracteres.")
    .optional(),
});

export type MoveOrCopyNodeFormValues = z.infer<typeof moveOrCopyNodeSchema>;

export const revertVersionSchema = z.object({
  majorVersion: z.boolean(),
  comment: z.string().trim().max(500, "Máximo 500 caracteres.").optional(),
});

export type RevertVersionFormValues = z.infer<typeof revertVersionSchema>;
