-- Migración 017: Esquemas de codificación 100% configurables basados en metadatos
-- y tabla de correlativos dinámicos por clave compuesta.
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

CREATE TABLE IF NOT EXISTS cat_esquemas_codificacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(60) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT NULL,
  separador VARCHAR(5) NOT NULL DEFAULT '-',
  digitos_correlativo INT NOT NULL DEFAULT 3,
  prefijo_revision VARCHAR(20) NOT NULL DEFAULT 'RV',
  digitos_revision INT NOT NULL DEFAULT 2,
  segmentos JSONB NOT NULL DEFAULT '[]'::jsonb,
  es_predeterminado BOOLEAN NOT NULL DEFAULT FALSE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_esquemas_cod_activo_pred
  ON cat_esquemas_codificacion (activo, es_predeterminado);

CREATE TABLE IF NOT EXISTS correlativos_dinamicos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  esquema_id UUID NOT NULL REFERENCES cat_esquemas_codificacion (id) ON DELETE CASCADE,
  clave_compuesta VARCHAR(255) NOT NULL,
  ultimo_numero INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_correlativos_dinamicos_esquema_clave UNIQUE (esquema_id, clave_compuesta)
);

-- Seed idempotente del esquema estándar inicial (EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX)
INSERT INTO cat_esquemas_codificacion (
  codigo, nombre, descripcion, separador, digitos_correlativo,
  prefijo_revision, digitos_revision, segmentos, es_predeterminado, activo, creado_por
) VALUES (
  'ESTANDAR_INSTITUCIONAL',
  'Estructura Institucional de Proyectos',
  'Estructura configurable basada en metadatos (Institución - Proyecto - Etapa - Especialidad - Tipo documental - Correlativo - Revisión)',
  '-',
  3,
  'RV',
  2,
  '[
    {"orden":1,"tipo":"PREFIJO_FIJO","etiqueta":"Institución","valorFijo":"EC","usaEnCorrelativo":false,"obligatorio":true},
    {"orden":2,"tipo":"METADATO","etiqueta":"Proyecto","campoClave":"proyectoCodigo","usaEnCorrelativo":true,"obligatorio":true},
    {"orden":3,"tipo":"METADATO","etiqueta":"Etapa","campoClave":"etapaCodigo","usaEnCorrelativo":true,"obligatorio":true},
    {"orden":4,"tipo":"METADATO","etiqueta":"Especialidad","campoClave":"especialidadCodigo","usaEnCorrelativo":true,"obligatorio":true},
    {"orden":5,"tipo":"METADATO","etiqueta":"Tipo documental","campoClave":"tipoDocumental","usaEnCorrelativo":true,"obligatorio":true},
    {"orden":6,"tipo":"CORRELATIVO","etiqueta":"Correlativo","usaEnCorrelativo":false,"obligatorio":true},
    {"orden":7,"tipo":"REVISION","etiqueta":"Revisión","usaEnCorrelativo":false,"obligatorio":true}
  ]'::jsonb,
  TRUE,
  TRUE,
  'system'
)
ON CONFLICT (codigo) DO NOTHING;

-- Migrar contadores previos de correlativos_documentos (si existe la tabla)
DO $$
DECLARE
  v_esquema_id UUID;
BEGIN
  SELECT id INTO v_esquema_id
  FROM cat_esquemas_codificacion
  WHERE codigo = 'ESTANDAR_INSTITUCIONAL'
  LIMIT 1;

  IF v_esquema_id IS NOT NULL AND to_regclass('public.correlativos_documentos') IS NOT NULL THEN
    INSERT INTO correlativos_dinamicos (esquema_id, clave_compuesta, ultimo_numero, updated_at)
    SELECT
      v_esquema_id,
      UPPER(proyecto_codigo) || '|' || UPPER(etapa_codigo) || '|' || UPPER(especialidad_codigo) || '|' || UPPER(tipo_documental_codigo),
      ultimo_numero,
      NOW()
    FROM correlativos_documentos
    ON CONFLICT (esquema_id, clave_compuesta) DO NOTHING;
  END IF;
END $$;
