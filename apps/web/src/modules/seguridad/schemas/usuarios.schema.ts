import { z } from "zod";
import { optionalEmailSchema, uniqueStringArraySchema } from "./common.schema";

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
