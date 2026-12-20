import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "El usuario o correo institucional es obligatorio."),
  password: z.string().min(1, "Ingrese su contraseña."),
  totp: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{6,8}$/.test(value), {
      message: "Ingrese un código de 6 a 8 dígitos numéricos.",
    })
    .optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
