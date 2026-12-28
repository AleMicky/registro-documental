import { z } from "zod";

export const campoOpcionSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, "El código es obligatorio")
    .max(60, "Máximo 60 caracteres")
    .regex(/^[^,|]+$/, 'El código no puede contener "," ni "|"'),
  valor: z
    .string()
    .trim()
    .min(1, "El valor es obligatorio")
    .max(160, "Máximo 160 caracteres"),
  atributos: z.record(z.string(), z.string().max(255)),
});

export type CampoOpcionFormValues = z.infer<typeof campoOpcionSchema>;
