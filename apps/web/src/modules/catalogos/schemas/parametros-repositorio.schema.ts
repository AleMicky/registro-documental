import { z } from "zod";

export const upsertParametroSchema = z.object({
  clave: z
    .string()
    .trim()
    .min(2, "La clave es obligatoria.")
    .max(80, "Máximo 80 caracteres.")
    .regex(/^[A-Za-z0-9_]+$/, "Solo letras, números y guion bajo."),
  valor: z
    .string()
    .trim()
    .min(1, "El valor es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  categoria: z.string().trim().min(2, "Categoría requerida.").max(60),
  descripcion: z.string().trim().max(300).optional(),
});

export type UpsertParametroFormValues = z.infer<typeof upsertParametroSchema>;
