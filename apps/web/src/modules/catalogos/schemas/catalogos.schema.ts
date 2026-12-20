import { z } from "zod";

export const areaFormSchema = z.object({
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
    .max(120, "Máximo 120 caracteres."),
  sigla: z.string().trim().max(20, "Máximo 20 caracteres."),
  descripcion: z.string().trim().max(500, "Máximo 500 caracteres."),
  orden: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 9999),
      "Ingrese un número entero entre 0 y 9999.",
    ),
  activo: z.boolean(),
});

export type AreaFormValues = z.infer<typeof areaFormSchema>;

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

export const plantillaNodoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre de la subcarpeta es obligatorio.")
    .max(200, "Máximo 200 caracteres."),
  title: z.string().trim().max(255, "Máximo 255 caracteres."),
  breakInheritance: z.boolean(),
});

export const plantillaFormSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la plantilla es obligatorio.")
    .max(120, "Máximo 120 caracteres."),
  descripcion: z.string().trim().max(500, "Máximo 500 caracteres."),
  activo: z.boolean(),
  estructura: z
    .array(plantillaNodoSchema)
    .min(1, "Agrega al menos una subcarpeta a la plantilla."),
});

export type PlantillaFormValues = z.infer<typeof plantillaFormSchema>;

export const applyPlantillaFormSchema = z.object({
  plantillaId: z.string().trim().min(1, "Seleccione una plantilla."),
});

export type ApplyPlantillaFormValues = z.infer<typeof applyPlantillaFormSchema>;

export const metadatoCampoFormSchema = z
  .object({
    tipoDocumentalId: z.string(),
    clave: z
      .string()
      .trim()
      .min(2, "La clave debe tener al menos 2 caracteres.")
      .max(64, "Máximo 64 caracteres.")
      .regex(
        /^[a-z][a-z0-9_]*$/,
        "Debe iniciar con minúscula y usar solo minúsculas, números y guion bajo (ej. numero_contrato).",
      ),
    etiqueta: z
      .string()
      .trim()
      .min(2, "La etiqueta visible es obligatoria.")
      .max(120, "Máximo 120 caracteres."),
    descripcion: z.string().trim().max(255, "Máximo 255 caracteres."),
    tipoDato: z.enum([
      "TEXTO",
      "TEXTAREA",
      "NUMERO",
      "MONEDA",
      "FECHA",
      "BOOLEANO",
      "SELECCION",
    ]),
    opcionesTexto: z.string(),
    obligatorio: z.boolean(),
    filtrable: z.boolean(),
    visibleEnTabla: z.boolean(),
    orden: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 9999),
        "Ingrese un número entero entre 0 y 9999.",
      ),
    activo: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.tipoDato === "SELECCION") {
      const opciones = values.opcionesTexto
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (opciones.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["opcionesTexto"],
          message:
            "Agrega al menos una opción permitida (una por línea o separadas por coma).",
        });
      }
    }
  });

export type MetadatoCampoFormValues = z.infer<typeof metadatoCampoFormSchema>;

export const correlativoSerieFormSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la serie es obligatorio.")
    .max(120, "Máximo 120 caracteres."),
  entidad: z.enum(["DOCUMENTO", "EXPEDIENTE"]),
  tipoDocumentalId: z.string(),
  areaId: z.string(),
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
