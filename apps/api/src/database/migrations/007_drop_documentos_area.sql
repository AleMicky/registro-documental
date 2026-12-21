-- Migración 007: Eliminar columna area de la tabla documentos

DROP INDEX IF EXISTS idx_documentos_area;

ALTER TABLE IF EXISTS documentos
  DROP COLUMN IF EXISTS area;
