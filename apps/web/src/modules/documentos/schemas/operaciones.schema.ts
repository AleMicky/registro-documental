import { z } from "zod";

export const moveDocumentoSchema = z
  .object({
    destinationType: z.enum(["expediente", "folder"]),
    expedienteId: z.string().trim(),
    targetFolderId: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    const campo =
      data.destinationType === "expediente" ? "expedienteId" : "targetFolderId";
    if (data[campo]) return;
    ctx.addIssue({
      code: "custom",
      message:
        campo === "expedienteId"
          ? "Seleccione el expediente destino."
          : "Seleccione la carpeta destino.",
      path: [campo],
    });
  });

export type MoveDocumentoFormValues = z.infer<typeof moveDocumentoSchema>;
