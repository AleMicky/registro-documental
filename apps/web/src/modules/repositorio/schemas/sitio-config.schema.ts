import { z } from "zod";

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
