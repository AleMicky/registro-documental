import { z } from "zod";

const optionalEmailSchema = z
  .string()
  .trim()
  .max(150, "Máximo 150 caracteres.")
  .refine(
    (val) => val === "" || z.email().safeParse(val).success,
    "Ingrese un correo electrónico válido.",
  );

const uniqueStringArraySchema = z
  .array(z.string().trim().min(1, "Valor inválido."))
  .refine(
    (items) => new Set(items).size === items.length,
    "No se permiten elementos duplicados.",
  );

export const createUsuarioSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "El usuario debe tener al menos 3 caracteres.")
    .max(80, "El usuario no puede superar los 80 caracteres.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Solo se permiten letras, números, puntos, guiones y guiones bajos.",
    ),
  firstName: z.string().trim().max(100, "Máximo 100 caracteres."),
  lastName: z.string().trim().max(100, "Máximo 100 caracteres."),
  email: optionalEmailSchema,
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128, "Máximo 128 caracteres."),
  temporaryPassword: z.boolean(),
  enabled: z.boolean(),
  syncAlfresco: z.boolean(),
  roles: uniqueStringArraySchema,
  groupIds: uniqueStringArraySchema,
});

export type CreateUsuarioFormValues = z.infer<typeof createUsuarioSchema>;

export const updateUsuarioSchema = z.object({
  firstName: z.string().trim().max(100, "Máximo 100 caracteres."),
  lastName: z.string().trim().max(100, "Máximo 100 caracteres."),
  email: optionalEmailSchema,
  enabled: z.boolean(),
});

export type UpdateUsuarioFormValues = z.infer<typeof updateUsuarioSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(128, "Máximo 128 caracteres."),
    confirmPassword: z.string().min(1, "Confirme la contraseña."),
    temporary: z.boolean(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const usuarioAccessSchema = z.object({
  roles: uniqueStringArraySchema,
  groupIds: uniqueStringArraySchema,
});

export type UsuarioAccessFormValues = z.infer<typeof usuarioAccessSchema>;

export const createRolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del rol debe tener al menos 2 caracteres.")
    .max(100, "Máximo 100 caracteres.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Solo se permiten letras, números, puntos, guiones y guiones bajos.",
    ),
  description: z.string().trim().max(255, "Máximo 255 caracteres."),
});

export type CreateRolFormValues = z.infer<typeof createRolSchema>;

export const updateRolSchema = z.object({
  description: z.string().trim().max(255, "Máximo 255 caracteres."),
});

export type UpdateRolFormValues = z.infer<typeof updateRolSchema>;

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
