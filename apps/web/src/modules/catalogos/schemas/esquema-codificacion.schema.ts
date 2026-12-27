import { z } from "zod";

export const segmentoCodificacionSchema = z.object({
  orden: z.number().int().min(1),
  tipo: z.enum(["PREFIJO_FIJO", "METADATO", "GESTION", "CORRELATIVO", "REVISION"]),
  etiqueta: z.string().trim().min(1, "La etiqueta es obligatoria").max(80),
  valorFijo: z.string().trim().max(40),
  campoClave: z.string().trim().max(60),
  usarNombre: z.boolean(),
  formatoFecha: z.enum(["AAAA", "AA", "AAMM", "AAAAMMDD"]),
  usaEnCorrelativo: z.boolean(),
  obligatorio: z.boolean(),
});

export const esquemaCodificacionFormSchema = z
  .object({
    nombre: z.string().trim().min(2, "El nombre es obligatorio").max(120),
    separador: z.string().trim().min(1, "Obligatorio").max(5),
    digitosCorrelativo: z.number().int().min(1).max(8),
    prefijoRevision: z.string().trim().min(1, "Obligatorio").max(20),
    digitosRevision: z.number().int().min(1).max(4),
    correlativoPorCarpeta: z.boolean(),
    segmentos: z.array(segmentoCodificacionSchema).min(1).max(15),
  })
  .superRefine((data, ctx) => {
    const corrCount = data.segmentos.filter(
      (s) => s.tipo === "CORRELATIVO",
    ).length;
    if (corrCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["segmentos"],
        message: "Debe existir exactamente un segmento de tipo Correlativo.",
      });
    }
  });

export type EsquemaCodificacionFormValues = z.infer<
  typeof esquemaCodificacionFormSchema
>;
