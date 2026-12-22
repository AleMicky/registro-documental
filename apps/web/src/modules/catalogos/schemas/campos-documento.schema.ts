import { z } from "zod";

export const createCampoDocumentoSchema = z.object({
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
      "Usa formato prefijo:propiedad (ej. ende:codigoContrato)",
    ),
  ambito: z.enum(["DOCUMENTO", "CARPETA"]),
  tipoControl: z.enum([
    "TEXTO",
    "TEXTAREA",
    "FECHA",
    "LISTA",
    "SELECT_CATALOGO",
  ]),
  catalogoFuente: z.string().trim().max(60),
});

export type CreateCampoDocumentoFormValues = z.infer<
  typeof createCampoDocumentoSchema
>;
