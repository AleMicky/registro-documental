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
