import { z } from "zod";

export const customPropertyRowSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "La clave de propiedad es obligatoria (ej. ende:propiedad)")
    .max(120, "Máximo 120 caracteres")
    .regex(
      /^[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+$/,
      "Usa formato prefijo:propiedad (ej. ende:expCodigo)",
    ),
  value: z.string().max(1000, "Máximo 1000 caracteres"),
});

export const carpetaAlfrescoMetadatosSchema = z.object({
  title: z.string().trim().max(255, "Máximo 255 caracteres"),
  description: z.string().trim().max(500, "Máximo 500 caracteres"),
  aplicarAspectoExpediente: z.boolean(),
  propiedadesParametrizadas: z.record(z.string(), z.string()),
  propiedadesExtra: z.array(customPropertyRowSchema).max(20),
});

export type CarpetaAlfrescoMetadatosFormValues = z.infer<
  typeof carpetaAlfrescoMetadatosSchema
>;

export const carpetaMetadatosConfigSchema = z.object({
  heredarASubcarpetas: z.boolean(),
  esquemaCodificacionId: z.string(),
  camposVisibles: z.array(z.string()),
  camposObligatorios: z.array(z.string()),
  valoresPorDefecto: z.record(z.string(), z.string()),
});

export type CarpetaMetadatosConfigFormValues = z.infer<
  typeof carpetaMetadatosConfigSchema
>;
