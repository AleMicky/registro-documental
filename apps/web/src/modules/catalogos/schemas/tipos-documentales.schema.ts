import { z } from "zod";

export const tipoDocumentalFormSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, "El código debe tener al menos 2 caracteres.")
    .max(40, "Máximo 40 caracteres.")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Solo letras, números, guiones y guiones bajos.",
    ),
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre es obligatorio.")
    .max(100, "Máximo 100 caracteres."),
  prefijoCodigo: z
    .string()
    .trim()
    .max(20, "Máximo 20 caracteres.")
    .regex(/^[a-zA-Z0-9_-]*$/, "Solo letras, números o guiones."),
  descripcion: z.string().trim().max(500, "Máximo 500 caracteres."),
  sinonimos: z.string().trim().max(500, "Máximo 500 caracteres."),
  plazoRetencionAnios: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 100),
      "Debe ser un número entre 1 y 100 años.",
    ),
  disposicionFinal: z.enum(["NONE", "CONSERVAR", "ARCHIVAR", "ELIMINAR"]),
  activo: z.boolean(),
});

export type TipoDocumentalFormValues = z.infer<typeof tipoDocumentalFormSchema>;
