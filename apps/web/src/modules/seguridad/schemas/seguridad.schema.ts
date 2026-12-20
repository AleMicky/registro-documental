import { z } from "zod";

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
  email: z
    .string()
    .trim()
    .max(150, "Máximo 150 caracteres.")
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Ingrese un correo electrónico válido.",
    ),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128, "Máximo 128 caracteres."),
  temporaryPassword: z.boolean(),
  enabled: z.boolean(),
  syncAlfresco: z.boolean(),
});

export type CreateUsuarioFormValues = z.infer<typeof createUsuarioSchema>;

export const updateUsuarioSchema = z.object({
  firstName: z.string().trim().max(100, "Máximo 100 caracteres."),
  lastName: z.string().trim().max(100, "Máximo 100 caracteres."),
  email: z
    .string()
    .trim()
    .max(150, "Máximo 150 caracteres.")
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Ingrese un correo electrónico válido.",
    ),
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

export const grupoFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del grupo debe tener al menos 2 caracteres.")
    .max(120, "Máximo 120 caracteres."),
  parentId: z.string(),
});

export type GrupoFormValues = z.infer<typeof grupoFormSchema>;
