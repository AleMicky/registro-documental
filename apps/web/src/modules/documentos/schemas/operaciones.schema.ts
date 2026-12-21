import { z } from "zod";

export const moveDocumentoSchema = z
  .object({
    destinationType: z.enum(["expediente", "folder"]),
    expedienteId: z.string().trim(),
    targetFolderId: z.string().trim(),
  })
  .refine(
    (data) =>
      data.destinationType === "expediente"
        ? data.expedienteId.length > 0
        : data.targetFolderId.length > 0,
    {
      message: "Seleccione un destino válido para mover el documento.",
      path: ["expedienteId"],
    },
  );

export type MoveDocumentoFormValues = z.infer<typeof moveDocumentoSchema>;
