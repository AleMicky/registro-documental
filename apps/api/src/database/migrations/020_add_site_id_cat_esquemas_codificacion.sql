-- Migración 020: Vincular esquemas de codificación directamente a un sitio Alfresco
-- site_id NULL = plantilla global heredable; site_id = '<siteId>' = esquema propio del sitio.

ALTER TABLE cat_esquemas_codificacion
  ADD COLUMN IF NOT EXISTS site_id VARCHAR(120) NULL;

CREATE INDEX IF NOT EXISTS idx_cat_esquemas_cod_site_id
  ON cat_esquemas_codificacion (site_id);
