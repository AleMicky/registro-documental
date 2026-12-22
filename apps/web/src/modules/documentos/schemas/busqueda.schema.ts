import { z } from "zod";

export const buscarDocumentosSchema = z.object({
  q: z.string().trim().max(200, "Máximo 200 caracteres."),
  tipoDocumental: z.string(),
  especialidadCodigo: z.string(),
  etapaCodigo: z.string(),
  confidencialidad: z.string(),
  estado: z.string(),
  expedienteId: z.string(),
  palabraClave: z.string().trim().max(120),
  soloVigentes: z.boolean(),
});

export type BuscarDocumentosFormValues = z.infer<typeof buscarDocumentosSchema>;
