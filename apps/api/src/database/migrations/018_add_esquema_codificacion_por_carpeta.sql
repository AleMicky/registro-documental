-- Migración 018: Soporte de múltiples esquemas de codificación asignables por carpeta
-- y opción de correlativo independiente por carpeta.

ALTER TABLE cat_esquemas_codificacion
  ADD COLUMN IF NOT EXISTS correlativo_por_carpeta BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE repo_carpeta_metadatos_config
  ADD COLUMN IF NOT EXISTS esquema_codificacion_id UUID NULL
  REFERENCES cat_esquemas_codificacion (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_repo_carpeta_metadatos_esquema
  ON repo_carpeta_metadatos_config (esquema_codificacion_id);
