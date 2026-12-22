import { z } from "zod";

export const sitioParametrosFormSchema = z.object({
  esquemaCodificacionId: z.string(),
  correlativoPorSitio: z.boolean(),
  prefijoSitio: z.string().trim().max(40, "Máximo 40 caracteres"),
  prefijoRevisionOverride: z.string().trim().max(20, "Máximo 20 caracteres"),
  digitosCorrelativoOverride: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const num = Number(val);
        return Number.isInteger(num) && num >= 2 && num <= 8;
      },
      { message: "Debe ser un entero entre 2 y 8" },
    ),
  parametrosOverride: z.record(z.string(), z.string()),
});

export type SitioParametrosFormValues = z.infer<
  typeof sitioParametrosFormSchema
>;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const sitioNotificacionesFormSchema = z.object({
  notificacionesActivas: z.boolean(),
  correoRemitente: z
    .string()
    .trim()
    .refine((val) => !val || emailRegex.test(val), {
      message: "Ingrese un correo remitente válido",
    }),
  correosTexto: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const items = val
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        return items.every((email) => emailRegex.test(email));
      },
      {
        message:
          "Todos los correos destinatarios deben tener un formato válido",
      },
    ),
  alertasRetencionActivas: z.boolean(),
  diasAvisoRetencion: z
    .string()
    .trim()
    .refine(
      (val) => {
        const num = Number(val);
        return Number.isInteger(num) && num >= 1 && num <= 365;
      },
      { message: "Debe ser un número entero entre 1 y 365" },
    ),
  notificarSubida: z.boolean(),
  notificarRevision: z.boolean(),
  notificarAprobacion: z.boolean(),
});

export type SitioNotificacionesFormValues = z.infer<
  typeof sitioNotificacionesFormSchema
>;
