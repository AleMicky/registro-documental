-- Migración 007: Eliminar tablas de correlativos, metadatos dinámicos y columna documentos.metadatos

DROP TABLE IF EXISTS cat_correlativos_contadores CASCADE;
DROP TABLE IF EXISTS cat_correlativos_series CASCADE;
DROP TABLE IF EXISTS cat_metadatos_campos CASCADE;

DROP INDEX IF EXISTS idx_documentos_metadatos_gin;

ALTER TABLE IF EXISTS documentos
  DROP COLUMN IF EXISTS metadatos;
