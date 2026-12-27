-- Migración 035: el formato del código se elige solo por sitio (pestaña
-- «Formato del código»); se quitan los guardados desde Metadatos. Idempotente.

UPDATE repo_carpeta_metadatos_config
SET esquema_codificacion_id = NULL
WHERE esquema_codificacion_id IS NOT NULL;
