import { z } from "zod";

export const auditoriaFilterSchema = z
  .object({
    usuario: z.string().trim().max(120, "Máximo 120 caracteres."),
    recursoTipo: z.string(),
    accion: z.string(),
    desde: z.string().trim(),
    hasta: z.string().trim(),
  })
  .refine(
    (data) => !data.desde || !data.hasta || data.hasta >= data.desde,
    {
      message: "La fecha final debe ser igual o posterior a la fecha inicial.",
      path: ["hasta"],
    },
  );

export type AuditoriaFilterFormValues = z.infer<typeof auditoriaFilterSchema>;

export const AUDITORIA_RECURSO_TIPOS = [
  "DOCUMENTO",
  "EXPEDIENTE",
  "SITIO",
  "ACL",
  "PAPELERA",
  "USUARIO",
  "ROL",
  "GRUPO",
  "CATALOGO",
  "PLANTILLA",
  "RECONCILIACION",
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
  "USUARIO_CREADO",
  "USUARIO_ACTUALIZADO",
  "USUARIO_PASSWORD_RESET",
  "USUARIO_ROLES_ACTUALIZADOS",
  "USUARIO_GRUPOS_ACTUALIZADOS",
  "USUARIO_ELIMINADO",
  "USUARIOS_IMPORTADOS_ALFRESCO",
  "ROL_CREADO",
  "ROL_ACTUALIZADO",
  "ROL_ELIMINADO",
  "GRUPO_CREADO",
  "GRUPO_ACTUALIZADO",
  "GRUPO_ROLES_ACTUALIZADOS",
  "GRUPO_MIEMBROS_AGREGADOS",
  "GRUPO_MIEMBRO_REMOVIDO",
  "GRUPO_ELIMINADO",
  "RECONCILIACION_EJECUTADA",
  "CATALOGO_AREA_CREADA",
  "CATALOGO_AREA_ACTUALIZADA",
  "CATALOGO_AREA_ELIMINADA",
  "CATALOGO_TIPO_CREADO",
  "CATALOGO_TIPO_ACTUALIZADO",
  "CATALOGO_TIPO_ELIMINADO",
  "PLANTILLA_CREADA",
  "PLANTILLA_ACTUALIZADA",
  "PLANTILLA_ELIMINADA",
  "PLANTILLA_APLICADA",
] as const;
