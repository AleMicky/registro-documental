import { z } from "zod";

export const crearRelacionSchema = z.object({
  tipoId: z.string().min(1, "Seleccione el tipo de relación."),
  destinoId: z.string().min(1, "Seleccione el documento relacionado."),
  observacion: z.string().trim().max(500, "Máximo 500 caracteres.").optional(),
});

export type CrearRelacionFormValues = z.infer<typeof crearRelacionSchema>;
