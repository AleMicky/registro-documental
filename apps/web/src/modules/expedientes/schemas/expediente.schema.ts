import { z } from "zod";
import type { ExpedienteEstado } from "../types/expediente.types";

export const EXPEDIENTE_ESTADOS: ExpedienteEstado[] = [
  "BORRADOR",
  "EN_TRAMITE",
  "ARCHIVADO",
  "CERRADO",
];

export const EXPEDIENTE_ESTADO_LABELS: Record<ExpedienteEstado, string> = {
  BORRADOR: "Borrador",
  EN_TRAMITE: "En trámite",
  ARCHIVADO: "Archivado",
  CERRADO: "Cerrado",
};

export const EXPEDIENTE_ESTADO_VARIANTS: Record<
  ExpedienteEstado,
  "default" | "secondary" | "outline" | "destructive"
> = {
  BORRADOR: "secondary",
  EN_TRAMITE: "default",
  ARCHIVADO: "outline",
  CERRADO: "outline",
};

export const createExpedienteSchema = z.object({
  codigo: z.string().trim().max(80, "Máximo 80 caracteres.").optional(),
  titulo: z
    .string()
    .trim()
    .min(1, "El título es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  descripcion: z.string().trim().optional(),
  tipoProyecto: z.string().trim().max(80, "Máximo 80 caracteres.").optional(),
  responsableUnidad: z
    .string()
    .trim()
    .max(120, "Máximo 120 caracteres.")
    .optional(),
  plantillaCarpetaId: z.string().trim().optional(),
  estado: z.enum(["BORRADOR", "EN_TRAMITE", "ARCHIVADO", "CERRADO"]),
});

export type CreateExpedienteFormValues = z.infer<typeof createExpedienteSchema>;

export const updateExpedienteSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "El título es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  descripcion: z.string().trim().optional(),
  estado: z.enum(["BORRADOR", "EN_TRAMITE", "ARCHIVADO", "CERRADO"]),
});

export type UpdateExpedienteFormValues = z.infer<typeof updateExpedienteSchema>;
