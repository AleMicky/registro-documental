import { z } from "zod";
import { uniqueStringArraySchema } from "./common.schema";

export const importAlfrescoUsersSchema = z.object({
  usernames: z
    .array(z.string().trim().min(1))
    .min(1, "Seleccione al menos un usuario de Alfresco para importar."),
  defaultPassword: z
    .string()
    .min(8, "La contraseña inicial debe tener al menos 8 caracteres.")
    .max(128, "Máximo 128 caracteres."),
  temporaryPassword: z.boolean(),
  syncGroups: z.boolean(),
  roles: uniqueStringArraySchema,
});

export type ImportAlfrescoUsersFormValues = z.infer<
  typeof importAlfrescoUsersSchema
>;
