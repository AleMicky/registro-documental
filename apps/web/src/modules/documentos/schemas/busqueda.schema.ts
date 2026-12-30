import { z } from "zod";
import { leerRangoFechas } from "../utils/rango-fechas";

export const buscarDocumentosSchema = z.object({
  q: z.string().trim().max(200, "Máximo 200 caracteres."),
  sitio: z.string(),
  extension: z.array(z.string()),
  /**
   * Filtros por clave del catálogo de metadatos. Los que no se rellenan llegan
   * como undefined: no deben bloquear el envío.
   */
  metadatos: z
    .record(
      z.string(),
      z.union([z.string(), z.array(z.string())]).optional(),
    )
    .superRefine((metadatos, ctx) => {
      for (const [clave, valor] of Object.entries(metadatos)) {
        const rango = typeof valor === "string" ? leerRangoFechas(valor) : null;
        // AAAA-MM-DD: se comparan como texto.
        if (rango?.desde && rango.hasta && rango.desde > rango.hasta) {
          ctx.addIssue({
            code: "custom",
            path: [clave],
            message: "La fecha final debe ser igual o posterior a la inicial.",
          });
        }
      }
    }),
});

export type BuscarDocumentosFormValues = z.infer<typeof buscarDocumentosSchema>;
