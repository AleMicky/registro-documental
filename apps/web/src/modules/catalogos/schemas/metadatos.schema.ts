import { z } from "zod";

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
