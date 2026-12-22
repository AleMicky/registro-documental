import { z } from "zod";

export const tagFormSchema = z.object({
  tag: z
    .string()
    .trim()
    .min(1, "Ingresa una etiqueta.")
    .max(100, "Máximo 100 caracteres."),
});

export type TagFormValues = z.infer<typeof tagFormSchema>;

export const comentarioFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Escribe un comentario.")
    .max(2000, "Máximo 2000 caracteres."),
});

export type ComentarioFormValues = z.infer<typeof comentarioFormSchema>;
