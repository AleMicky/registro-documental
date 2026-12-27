-- Migración 027: índices para las búsquedas "contiene" (ILIKE '%texto%' y
-- alfresco_path LIKE '%/Sites/x/%'), que un índice B-tree no puede usar.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_documentos_codigo_trgm
  ON documentos USING gin (codigo gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_documentos_titulo_trgm
  ON documentos USING gin (titulo gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_documentos_descripcion_trgm
  ON documentos USING gin (descripcion gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_documentos_nombre_archivo_trgm
  ON documentos USING gin (nombre_archivo gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_documentos_palabras_clave_trgm
  ON documentos USING gin ((palabras_clave::text) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_documentos_alfresco_path_trgm
  ON documentos USING gin (alfresco_path gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_expedientes_alfresco_path_trgm
  ON expedientes USING gin (alfresco_path gin_trgm_ops);
