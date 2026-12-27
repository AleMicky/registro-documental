-- Migración 029: campos de metadatos por sitio Alfresco.
-- site_id NULL = campo global (los ya existentes); con valor = solo ese sitio.
-- La clave sigue siendo única porque la propiedad en Alfresco es global.
-- Idempotente.

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS site_id VARCHAR(120) NULL;

CREATE INDEX IF NOT EXISTS idx_cat_campos_documento_site_id
  ON cat_campos_documento (site_id);
