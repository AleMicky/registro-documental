import { z } from "zod";
import { uniqueStringArraySchema } from "./common.schema";

export const createGrupoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del grupo debe tener al menos 2 caracteres.")
    .max(120, "Máximo 120 caracteres."),
  parentId: z.string(),
  roles: uniqueStringArraySchema,
});

export type CreateGrupoFormValues = z.infer<typeof createGrupoSchema>;

export const updateGrupoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del grupo debe tener al menos 2 caracteres.")
    .max(120, "Máximo 120 caracteres."),
});

export type UpdateGrupoFormValues = z.infer<typeof updateGrupoSchema>;

export const addGrupoMiembrosSchema = z.object({
  userIds: z
    .array(z.string().trim().min(1, "Usuario inválido."))
    .min(1, "Seleccione al menos un usuario para agregar.")
    .refine(
      (items) => new Set(items).size === items.length,
      "No se permiten usuarios duplicados.",
    ),
});

export type AddGrupoMiembrosFormValues = z.infer<typeof addGrupoMiembrosSchema>;

export const syncGrupoRolesSchema = z.object({
  roles: uniqueStringArraySchema,
});

export type SyncGrupoRolesFormValues = z.infer<typeof syncGrupoRolesSchema>;
