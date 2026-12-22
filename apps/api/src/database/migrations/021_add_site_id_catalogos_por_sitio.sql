-- Migración 021: Catálogos de negocio dinámicos por sitio Alfresco
-- Agrega site_id nullable a cat_tipos_documentales, cat_especialidades,
-- cat_etapas y cat_palabras_clave, y actualiza la unicidad para permitir
-- códigos independientes por sitio (site_id NULL = global heredable).

-- 1. cat_tipos_documentales
ALTER TABLE cat_tipos_documentales
  ADD COLUMN IF NOT EXISTS site_id VARCHAR(120) NULL;

ALTER TABLE cat_tipos_documentales
  DROP CONSTRAINT IF EXISTS cat_tipos_documentales_codigo_key;
ALTER TABLE cat_tipos_documentales
  DROP CONSTRAINT IF EXISTS cat_tipos_documentales_nombre_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_tipos_doc_site_codigo
  ON cat_tipos_documentales (COALESCE(site_id, ''), codigo);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_tipos_doc_site_nombre
  ON cat_tipos_documentales (COALESCE(site_id, ''), nombre);
CREATE INDEX IF NOT EXISTS idx_cat_tipos_doc_site_id
  ON cat_tipos_documentales (site_id);

-- 2. cat_especialidades
ALTER TABLE cat_especialidades
  ADD COLUMN IF NOT EXISTS site_id VARCHAR(120) NULL;

ALTER TABLE cat_especialidades
  DROP CONSTRAINT IF EXISTS cat_especialidades_codigo_key;
ALTER TABLE cat_especialidades
  DROP CONSTRAINT IF EXISTS cat_especialidades_nombre_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_especialidades_site_codigo
  ON cat_especialidades (COALESCE(site_id, ''), codigo);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_especialidades_site_nombre
  ON cat_especialidades (COALESCE(site_id, ''), nombre);
CREATE INDEX IF NOT EXISTS idx_cat_especialidades_site_id
  ON cat_especialidades (site_id);

-- 3. cat_etapas
ALTER TABLE cat_etapas
  ADD COLUMN IF NOT EXISTS site_id VARCHAR(120) NULL;

ALTER TABLE cat_etapas
  DROP CONSTRAINT IF EXISTS cat_etapas_codigo_key;
ALTER TABLE cat_etapas
  DROP CONSTRAINT IF EXISTS cat_etapas_nombre_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_etapas_site_codigo
  ON cat_etapas (COALESCE(site_id, ''), codigo);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_etapas_site_nombre
  ON cat_etapas (COALESCE(site_id, ''), nombre);
CREATE INDEX IF NOT EXISTS idx_cat_etapas_site_id
  ON cat_etapas (site_id);

-- 4. cat_palabras_clave
ALTER TABLE cat_palabras_clave
  ADD COLUMN IF NOT EXISTS site_id VARCHAR(120) NULL;

ALTER TABLE cat_palabras_clave
  DROP CONSTRAINT IF EXISTS cat_palabras_clave_codigo_key;
ALTER TABLE cat_palabras_clave
  DROP CONSTRAINT IF EXISTS cat_palabras_clave_nombre_normalizado_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_palabras_clave_site_codigo
  ON cat_palabras_clave (COALESCE(site_id, ''), codigo);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_palabras_clave_site_nombre
  ON cat_palabras_clave (COALESCE(site_id, ''), nombre_normalizado);
CREATE INDEX IF NOT EXISTS idx_cat_palabras_clave_site_id
  ON cat_palabras_clave (site_id);
