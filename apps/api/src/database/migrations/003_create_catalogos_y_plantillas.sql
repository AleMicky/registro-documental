-- Crea catálogos administrables (áreas, tipos documentales con retención y plantillas de carpetas)

CREATE TABLE IF NOT EXISTS cat_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL UNIQUE,
  sigla VARCHAR(20) NULL,
  descripcion TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  orden INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_areas_activo_orden ON cat_areas (activo, orden, nombre);

CREATE TABLE IF NOT EXISTS cat_tipos_documentales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  prefijo_codigo VARCHAR(20) NULL,
  descripcion TEXT NULL,
  plazo_retencion_anios INT NULL,
  disposicion_final VARCHAR(30) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_tipos_doc_activo ON cat_tipos_documentales (activo, nombre);

CREATE TABLE IF NOT EXISTS cat_plantillas_carpetas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(120) NOT NULL UNIQUE,
  descripcion TEXT NULL,
  estructura JSONB NOT NULL DEFAULT '[]'::jsonb,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed idempotente de tipos documentales base
INSERT INTO cat_tipos_documentales (codigo, nombre, prefijo_codigo, descripcion, plazo_retencion_anios, disposicion_final)
VALUES
  ('RESOLUCION', 'Resolución', 'RES', 'Resoluciones administrativas o de directorio', 10, 'CONSERVAR'),
  ('INFORME', 'Informe', 'INF', 'Informes técnicos, legales o administrativos', 5, 'ARCHIVAR'),
  ('CONTRATO', 'Contrato', 'CON', 'Contratos, convenios y adendas', 10, 'CONSERVAR'),
  ('CARTA', 'Carta / Nota', 'CAR', 'Correspondencia externa e interna', 3, 'ARCHIVAR'),
  ('ACTA', 'Acta', 'ACT', 'Actas de reunión, entrega o directorio', 10, 'CONSERVAR'),
  ('MEMORANDUM', 'Memorándum', 'MEM', 'Comunicaciones internas', 3, 'ELIMINAR'),
  ('OTRO', 'Otro documento', 'DOC', 'Otros respaldos documentales', 5, 'ARCHIVAR')
ON CONFLICT (codigo) DO NOTHING;

-- Seed idempotente de plantillas iniciales
INSERT INTO cat_plantillas_carpetas (nombre, descripcion, estructura)
VALUES
  (
    'Expediente Estándar',
    'Estructura base por etapas para expedientes institucionales',
    '[
      {"name":"01_Antecedentes","title":"Antecedentes","description":"Documentación inicial y solicitudes"},
      {"name":"02_Informes","title":"Informes","description":"Informes técnicos y legales"},
      {"name":"03_Resoluciones","title":"Resoluciones","description":"Resoluciones y aprobaciones"},
      {"name":"04_Anexos","title":"Anexos","description":"Documentación complementaria"}
    ]'::jsonb
  ),
  (
    'Proceso de Contratación',
    'Estructura estándar para licitaciones y contratos con subcarpeta restringida',
    '[
      {"name":"01_Convocatoria","title":"Convocatoria y DBC"},
      {"name":"02_Propuestas","title":"Propuestas recibidas"},
      {"name":"03_Evaluacion_Reservada","title":"Evaluación (Restringida)","breakInheritance":true},
      {"name":"04_Adjudicacion_y_Contrato","title":"Adjudicación y Contrato"}
    ]'::jsonb
  )
ON CONFLICT (nombre) DO NOTHING;
