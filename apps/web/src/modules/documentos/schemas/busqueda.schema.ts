import { z } from "zod";

export const buscarDocumentosSchema = z
  .object({
    q: z.string().trim().max(200, "Máximo 200 caracteres."),
    tipoDocumental: z.string(),
    especialidadCodigo: z.string(),
    etapaCodigo: z.string(),
    confidencialidad: z.string(),
    estado: z.string(),
    expedienteId: z.string(),
    palabraClave: z.string().trim().max(120),
    soloVigentes: z.boolean(),
    revision: z.string().trim().max(10, "Máximo 10 caracteres."),
    fechaDesde: z.string(),
    fechaHasta: z.string(),
  })
  // Las fechas llegan como AAAA-MM-DD: se comparan como texto.
  .refine((v) => !v.fechaDesde || !v.fechaHasta || v.fechaDesde <= v.fechaHasta, {
    message: "Debe ser igual o posterior a la fecha inicial.",
    path: ["fechaHasta"],
  });

export type BuscarDocumentosFormValues = z.infer<typeof buscarDocumentosSchema>;
