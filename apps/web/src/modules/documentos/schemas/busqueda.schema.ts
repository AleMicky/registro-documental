import { z } from "zod";

export const buscarDocumentosSchema = z.object({
  q: z.string().trim().max(200, "Máximo 200 caracteres."),
  tipoDocumental: z.string(),
  confidencialidad: z.string(),
  estado: z.string(),
  expedienteId: z.string(),
});

export type BuscarDocumentosFormValues = z.infer<typeof buscarDocumentosSchema>;
