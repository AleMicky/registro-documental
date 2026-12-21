import { z } from "zod";

export const correlativoSerieFormSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la serie es obligatorio.")
    .max(120, "Máximo 120 caracteres."),
  entidad: z.enum(["DOCUMENTO", "EXPEDIENTE"]),
  tipoDocumentalId: z.string(),
  prefijo: z
    .string()
    .trim()
    .min(1, "El prefijo es obligatorio.")
    .max(20, "Máximo 20 caracteres.")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Solo letras, números, guiones y guiones bajos.",
    ),
  formato: z
    .string()
    .trim()
    .min(4, "El formato es obligatorio.")
    .max(120, "Máximo 120 caracteres.")
    .regex(
      /\{SEQ(?::[2-8])?\}/,
      "Debe incluir {SEQ} o {SEQ:4} (de 2 a 8 dígitos).",
    ),
  reinicio: z.enum(["ANUAL", "CONTINUO"]),
  numeroInicial: z
    .string()
    .trim()
    .refine(
      (v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 9999999,
      "Debe ser un entero mayor o igual a 1.",
    ),
  autoAsignar: z.boolean(),
  permitirManual: z.boolean(),
  activo: z.boolean(),
});

export type CorrelativoSerieFormValues = z.infer<
  typeof correlativoSerieFormSchema
>;

export const ajustarContadorFormSchema = z.object({
  ultimoNumero: z
    .string()
    .trim()
    .refine(
      (v) => /^\d+$/.test(v) && Number(v) >= 0 && Number(v) <= 9999999,
      "Ingrese un número entero mayor o igual a 0.",
    ),
  periodo: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === "" || (/^\d{4}$/.test(v) && Number(v) >= 2000 && Number(v) <= 2100),
      "Ingrese un año válido (ej. 2026).",
    ),
});

export type AjustarContadorFormValues = z.infer<
  typeof ajustarContadorFormSchema
>;
