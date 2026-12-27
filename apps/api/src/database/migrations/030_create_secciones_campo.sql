-- Migración 030: secciones para agrupar los campos de metadatos de cada sitio.
-- cat_campos_documento.grupo guarda el nombre; METADATOS significa sin sección.
-- Idempotente.

CREATE TABLE IF NOT EXISTS cat_secciones_campo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id VARCHAR(120) NOT NULL,
  nombre VARCHAR(40) NOT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cat_secciones_campo UNIQUE (site_id, nombre)
);

INSERT INTO cat_secciones_campo (site_id, nombre)
SELECT DISTINCT site_id, grupo
FROM cat_campos_documento
WHERE site_id IS NOT NULL AND grupo <> 'METADATOS'
ON CONFLICT (site_id, nombre) DO NOTHING;
