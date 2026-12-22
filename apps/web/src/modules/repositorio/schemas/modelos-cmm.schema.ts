import { z } from "zod";

export const createCmmModelSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z][a-zA-Z0-9_-]{1,63}$/,
      "Alfanumérico sin espacios (inicia con letra).",
    ),
  namespacePrefix: z
    .string()
    .trim()
    .regex(
      /^[a-z][a-z0-9]{1,20}$/,
      "Minúsculas y números (inicia con letra minúscula).",
    ),
  namespaceUri: z
    .string()
    .trim()
    .min(5, "Ingresa una URI de espacio de nombres válida.")
    .max(255),
  description: z.string().trim().max(500).optional(),
});

export type CreateCmmModelFormValues = z.infer<typeof createCmmModelSchema>;
