import { z } from "zod";

export const alfrescoSiteVisibilitySchema = z.enum([
  "PRIVATE",
  "MODERATED",
  "PUBLIC",
]);

export const alfrescoSiteRoleSchema = z.enum([
  "SiteManager",
  "SiteCollaborator",
  "SiteContributor",
  "SiteConsumer",
]);

export const alfrescoNodeRoleSchema = z.enum([
  "Coordinator",
  "Collaborator",
  "Contributor",
  "Editor",
  "Consumer",
]);

export const alfrescoAccessStatusSchema = z.enum(["ALLOWED", "DENIED"]);

export const createSitioSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "El nombre del sitio debe tener al menos 2 caracteres.")
    .max(150, "Máximo 150 caracteres."),
  id: z
    .string()
    .trim()
    .max(64, "Máximo 64 caracteres.")
    .refine(
      (val) => val === "" || /^[a-zA-Z0-9-]+$/.test(val),
      "El identificador solo puede contener letras, números y guiones.",
    ),
  visibility: alfrescoSiteVisibilitySchema,
  description: z.string().trim().max(500, "Máximo 500 caracteres."),
});

export type CreateSitioFormValues = z.infer<typeof createSitioSchema>;

export const updateSitioSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "El nombre del sitio debe tener al menos 2 caracteres.")
    .max(150, "Máximo 150 caracteres."),
  visibility: alfrescoSiteVisibilitySchema,
  description: z.string().trim().max(500, "Máximo 500 caracteres."),
});

export type UpdateSitioFormValues = z.infer<typeof updateSitioSchema>;

export const addSiteGroupMemberSchema = z.object({
  groupId: z.string().trim().min(1, "Seleccione un grupo para agregar."),
  role: alfrescoSiteRoleSchema,
});

export type AddSiteGroupMemberFormValues = z.infer<
  typeof addSiteGroupMemberSchema
>;

export const addSitePersonMemberSchema = z.object({
  username: z.string().trim().min(1, "Seleccione un usuario para agregar."),
  role: alfrescoSiteRoleSchema,
});

export type AddSitePersonMemberFormValues = z.infer<
  typeof addSitePersonMemberSchema
>;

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
  description: z.string().trim().max(500, "Máximo 500 caracteres."),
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
