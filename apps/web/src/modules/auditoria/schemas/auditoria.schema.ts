import { z } from "zod";

export const auditoriaFilterSchema = z.object({
  usuario: z.string().trim().max(120, "Máximo 120 caracteres."),
  recursoTipo: z.string(),
  accion: z.string(),
});

export type AuditoriaFilterFormValues = z.infer<typeof auditoriaFilterSchema>;

export const AUDITORIA_RECURSO_TIPOS = [
  "DOCUMENTO",
  "EXPEDIENTE",
  "SITIO",
  "ACL",
  "PAPELERA",
] as const;

export const AUDITORIA_ACCIONES = [
  "DOCUMENTO_CREADO",
  "DOCUMENTO_CATALOGADO",
  "DOCUMENTO_ACTUALIZADO",
  "DOCUMENTO_VERSIONADO",
  "DOCUMENTO_MOVIDO",
  "DOCUMENTO_DESCARGADO",
  "DOCUMENTO_VISUALIZADO",
  "DOCUMENTO_ELIMINADO",
  "EXPEDIENTE_CREADO",
  "EXPEDIENTE_ACTUALIZADO",
  "EXPEDIENTE_ELIMINADO",
  "SITIO_CREADO",
  "SITIO_ACTUALIZADO",
  "SITIO_ELIMINADO",
  "ACL_ACTUALIZADA",
  "PAPELERA_RESTAURADA",
  "PAPELERA_PURGADA",
] as const;
