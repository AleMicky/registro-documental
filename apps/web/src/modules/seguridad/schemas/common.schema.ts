import { z } from "zod";

export const optionalEmailSchema = z
  .string()
  .trim()
  .max(150, "Máximo 150 caracteres.")
  .refine(
    (val) => val === "" || z.email().safeParse(val).success,
    "Ingrese un correo electrónico válido.",
  );

export const uniqueStringArraySchema = z
  .array(z.string().trim().min(1, "Valor inválido."))
  .refine(
    (items) => new Set(items).size === items.length,
    "No se permiten elementos duplicados.",
  );
