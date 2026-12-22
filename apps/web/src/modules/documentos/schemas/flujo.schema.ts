import { z } from "zod";

export const ejecutarTransicionSchema = z.object({
  estadoDestino: z.string().trim().min(1, "Seleccione una acción del flujo."),
  comentario: z.string().trim().max(2000, "Máximo 2000 caracteres.").optional(),
  evidencia: z.string().trim().max(1000, "Máximo 1000 caracteres.").optional(),
});

export type EjecutarTransicionFormValues = z.infer<
  typeof ejecutarTransicionSchema
>;
