-- Migración 005: Series y contadores correlativos institucionales atómicos

CREATE TABLE IF NOT EXISTS cat_correlativos_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(120) NOT NULL,
  entidad VARCHAR(20) NOT NULL DEFAULT 'DOCUMENTO',
  tipo_documental_id UUID NULL REFERENCES cat_tipos_documentales (id) ON DELETE CASCADE,
  area_id UUID NULL REFERENCES cat_areas (id) ON DELETE CASCADE,
  prefijo VARCHAR(20) NOT NULL,
  formato VARCHAR(120) NOT NULL DEFAULT '{PREFIJO}-{ANIO}-{SEQ:4}',
  reinicio VARCHAR(20) NOT NULL DEFAULT 'ANUAL',
  numero_inicial INT NOT NULL DEFAULT 1,
  auto_asignar BOOLEAN NOT NULL DEFAULT TRUE,
  permitir_manual BOOLEAN NOT NULL DEFAULT TRUE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_correlativos_ambito
  ON cat_correlativos_series (entidad, tipo_documental_id, area_id)
  NULLS NOT DISTINCT;

CREATE INDEX IF NOT EXISTS idx_cat_correlativos_series_entidad
  ON cat_correlativos_series (entidad, activo);

CREATE TABLE IF NOT EXISTS cat_correlativos_contadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  serie_id UUID NOT NULL REFERENCES cat_correlativos_series (id) ON DELETE CASCADE,
  periodo INT NOT NULL DEFAULT 0,
  ultimo_numero INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (serie_id, periodo)
);

-- Seeds idempotentes: una serie anual para cada tipo documental base + serie de expedientes
INSERT INTO cat_correlativos_series (
  nombre, entidad, tipo_documental_id, area_id, prefijo, formato,
  reinicio, numero_inicial, auto_asignar, permitir_manual, activo
)
SELECT
  'Correlativo ' || t.nombre,
  'DOCUMENTO',
  t.id,
  NULL,
  COALESCE(NULLIF(TRIM(t.prefijo_codigo), ''), LEFT(t.codigo, 4)),
  '{PREFIJO}-{ANIO}-{SEQ:4}',
  'ANUAL',
  1,
  TRUE,
  TRUE,
  TRUE
FROM cat_tipos_documentales t
WHERE NOT EXISTS (
  SELECT 1
  FROM cat_correlativos_series s
  WHERE s.entidad = 'DOCUMENTO'
    AND s.tipo_documental_id = t.id
    AND s.area_id IS NULL
);

INSERT INTO cat_correlativos_series (
  nombre, entidad, tipo_documental_id, area_id, prefijo, formato,
  reinicio, numero_inicial, auto_asignar, permitir_manual, activo
)
SELECT
  'Expedientes Institucionales',
  'EXPEDIENTE',
  NULL,
  NULL,
  'EXP',
  '{PREFIJO}-{ANIO}-{SEQ:4}',
  'ANUAL',
  1,
  TRUE,
  TRUE,
  TRUE
WHERE NOT EXISTS (
  SELECT 1
  FROM cat_correlativos_series s
  WHERE s.entidad = 'EXPEDIENTE'
    AND s.tipo_documental_id IS NULL
    AND s.area_id IS NULL
);
