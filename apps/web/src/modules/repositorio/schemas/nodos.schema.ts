import { z } from "zod";

export const alfrescoNodeRoleSchema = z.enum([
  "Coordinator",
  "Collaborator",
  "Contributor",
  "Editor",
  "Consumer",
]);

export const alfrescoAccessStatusSchema = z.enum(["ALLOWED", "DENIED"]);

export const repoFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre de la carpeta es obligatorio.")
    .max(200, "Máximo 200 caracteres.")
    .refine(
      (val) => !/[\\/:*?"<>|]/.test(val),
      'El nombre no puede contener caracteres inválidos (\\ / : * ? " < > |).',
    ),
  title: z.string().trim().max(255, "Máximo 255 caracteres."),
  description: z
    .string()
    .trim()
    .min(1, "La descripción de la carpeta es obligatoria.")
    .max(500, "Máximo 500 caracteres."),
});

export type RepoFolderFormValues = z.infer<typeof repoFolderSchema>;

export const addNodePermissionRuleSchema = z.object({
  authorityKind: z.enum(["group", "user"]),
  authorityId: z
    .string()
    .trim()
    .min(1, "Seleccione un grupo o usuario para asignar el permiso."),
  name: alfrescoNodeRoleSchema,
  accessStatus: alfrescoAccessStatusSchema,
});

export type AddNodePermissionRuleFormValues = z.infer<
  typeof addNodePermissionRuleSchema
>;

export const nodePermissionEntrySchema = z.object({
  authorityId: z.string().trim().min(1, "Autoridad inválida.").max(150),
  name: z.string().trim().min(1, "Rol inválido."),
  accessStatus: alfrescoAccessStatusSchema,
});

export const updateNodePermissionsSchema = z.object({
  isInheritanceEnabled: z.boolean(),
  locallySet: z.array(nodePermissionEntrySchema),
});

export type UpdateNodePermissionsFormValues = z.infer<
  typeof updateNodePermissionsSchema
>;
