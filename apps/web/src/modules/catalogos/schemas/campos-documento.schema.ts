import { z } from "zod";

export const TIPOS_CONTROL_OPTIONS = [
  { value: "TEXTO", label: "Texto corto" },
  { value: "TEXTAREA", label: "Texto largo" },
  { value: "NUMERO", label: "Número" },
  { value: "FECHA", label: "Fecha" },
  { value: "BOOLEANO", label: "Sí / No (Switch)" },
  { value: "SELECCION", label: "Selección única (Select)" },
  { value: "SELECCION_MULTIPLE", label: "Selección múltiple" },
  { value: "LISTA", label: "Lista libre (valores por coma)" },
  { value: "SELECT_CATALOGO", label: "Catálogo del sistema" },
] as const;

export const CATALOGO_FUENTE_OPTIONS = [
  { value: "tipos-documentales", label: "Tipos documentales" },
  { value: "especialidades", label: "Especialidades" },
  { value: "etapas", label: "Etapas del proyecto" },
  { value: "niveles-confidencialidad", label: "Niveles de confidencialidad" },
  { value: "estados-documentales", label: "Estados documentales" },
] as const;

/** Las opciones se guardan como "CODIGO|Valor"; sin "|" el código es el valor. */
export function parseOpcion(opcion: string): { value: string; label: string } {
  const [codigo, ...resto] = opcion.split("|");
  const valor = resto.join("|");
  return valor
    ? { value: codigo, label: `${codigo} — ${valor}` }
    : { value: opcion, label: opcion };
}

export const createCampoDocumentoSchema = z
  .object({
    clave: z
      .string()
      .trim()
      .min(2, "La clave debe tener al menos 2 caracteres")
      .max(60, "Máximo 60 caracteres")
      .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "Solo letras, números y guion bajo"),
    etiqueta: z
      .string()
      .trim()
      .min(2, "La etiqueta es obligatoria")
      .max(120, "Máximo 120 caracteres"),
    alfrescoPropiedad: z
      .string()
      .trim()
      .min(3, "La propiedad Alfresco es obligatoria")
      .max(120, "Máximo 120 caracteres")
      .regex(
        /^[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+$/,
        "Usa formato prefijo:propiedad (ej. endedin:prioridad)",
      ),
    ambito: z.enum(["DOCUMENTO", "CARPETA"]),
    tipoControl: z.enum([
      "TEXTO",
      "TEXTAREA",
      "NUMERO",
      "FECHA",
      "BOOLEANO",
      "SELECCION",
      "SELECCION_MULTIPLE",
      "LISTA",
      "SELECT_CATALOGO",
    ]),
    catalogoFuente: z.string().trim().max(60),
    opciones: z.array(z.string().trim().min(1)).max(100),
    placeholder: z.string().trim().max(160),
    descripcion: z.string().trim().max(255),
  })
  .superRefine((data, ctx) => {
    if (
      (data.tipoControl === "SELECCION" ||
        data.tipoControl === "SELECCION_MULTIPLE") &&
      data.opciones.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["opciones"],
        message: "Agrega al menos una opción para este tipo de campo.",
      });
    }
    if (data.tipoControl === "SELECT_CATALOGO" && !data.catalogoFuente) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["catalogoFuente"],
        message: "Selecciona el catálogo fuente.",
      });
    }
  });

export type CreateCampoDocumentoFormValues = z.infer<
  typeof createCampoDocumentoSchema
>;
