-- Migración 013: Catálogo parametrizable de campos de metadatos (DOCUMENTO y CARPETA)
-- mapeados dinámicamente a propiedades de Alfresco (ende:* / cm:*).
-- Cero valores quemados en código.
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

CREATE TABLE IF NOT EXISTS cat_campos_documento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clave VARCHAR(60) NOT NULL UNIQUE,
  etiqueta VARCHAR(120) NOT NULL,
  alfresco_propiedad VARCHAR(120) NOT NULL,
  ambito VARCHAR(30) NOT NULL DEFAULT 'DOCUMENTO',
  tipo_control VARCHAR(30) NOT NULL DEFAULT 'TEXTO',
  catalogo_fuente VARCHAR(60) NULL,
  grupo VARCHAR(40) NOT NULL DEFAULT 'METADATOS',
  visible_por_defecto BOOLEAN NOT NULL DEFAULT TRUE,
  obligatorio_por_defecto BOOLEAN NOT NULL DEFAULT FALSE,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS ambito VARCHAR(30) NOT NULL DEFAULT 'DOCUMENTO';

CREATE INDEX IF NOT EXISTS idx_cat_campos_doc_activo_orden
  ON cat_campos_documento (ambito, activo, orden);

ALTER TABLE repo_carpeta_metadatos_config
  ADD COLUMN IF NOT EXISTS campos_visibles JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE repo_carpeta_metadatos_config
  ADD COLUMN IF NOT EXISTS valores_por_defecto JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ============================================================================
-- SEEDS IDEMPOTENTES — CAMPOS DE DOCUMENTO (ende:fichaDocumental / cm:*)
-- ============================================================================

INSERT INTO cat_campos_documento (
  clave, etiqueta, alfresco_propiedad, ambito, tipo_control, catalogo_fuente,
  grupo, visible_por_defecto, obligatorio_por_defecto, orden, activo, creado_por
) VALUES
  ('tipoDocumental', 'Tipo documental', 'ende:tipoDocumental', 'DOCUMENTO', 'SELECT_CATALOGO', 'tipos-documentales', 'CLASIFICACION', TRUE, FALSE, 10, TRUE, 'system'),
  ('especialidadCodigo', 'Especialidad', 'ende:especialidad', 'DOCUMENTO', 'SELECT_CATALOGO', 'especialidades', 'CLASIFICACION', TRUE, FALSE, 20, TRUE, 'system'),
  ('etapaCodigo', 'Etapa del proyecto', 'ende:etapa', 'DOCUMENTO', 'SELECT_CATALOGO', 'etapas', 'CLASIFICACION', TRUE, FALSE, 30, TRUE, 'system'),
  ('confidencialidad', 'Confidencialidad', 'ende:confidencialidad', 'DOCUMENTO', 'SELECT_CATALOGO', 'niveles-confidencialidad', 'CLASIFICACION', TRUE, FALSE, 40, TRUE, 'system'),
  ('estado', 'Estado documental', 'ende:estado', 'DOCUMENTO', 'SELECT_CATALOGO', 'estados-documentales', 'CLASIFICACION', TRUE, FALSE, 50, TRUE, 'system'),
  ('codigo', 'Código documental', 'ende:codigo', 'DOCUMENTO', 'TEXTO', NULL, 'CLASIFICACION', TRUE, FALSE, 60, TRUE, 'system'),
  ('codigoOrigen', 'Código de origen (histórico)', 'ende:codigoOrigen', 'DOCUMENTO', 'TEXTO', NULL, 'CLASIFICACION', TRUE, FALSE, 70, TRUE, 'system'),
  ('descripcion', 'Descripción / Resumen', 'cm:description', 'DOCUMENTO', 'TEXTAREA', NULL, 'CLASIFICACION', TRUE, FALSE, 80, TRUE, 'system'),
  ('fechaDocumento', 'Fecha del documento', 'ende:fechaDocumento', 'DOCUMENTO', 'FECHA', NULL, 'METADATOS', TRUE, FALSE, 90, TRUE, 'system'),
  ('responsable', 'Responsable / Custodio', 'ende:responsable', 'DOCUMENTO', 'TEXTO', NULL, 'METADATOS', TRUE, FALSE, 100, TRUE, 'system'),
  ('elaboro', 'Elaboró', 'ende:elaboro', 'DOCUMENTO', 'TEXTO', NULL, 'APROBACION', TRUE, FALSE, 110, TRUE, 'system'),
  ('reviso', 'Revisó', 'ende:reviso', 'DOCUMENTO', 'LISTA', NULL, 'APROBACION', TRUE, FALSE, 120, TRUE, 'system'),
  ('aprobo', 'Aprobó', 'ende:aprobo', 'DOCUMENTO', 'TEXTO', NULL, 'APROBACION', TRUE, FALSE, 130, TRUE, 'system'),
  ('evidenciaAprobacion', 'Evidencia de aprobación', 'ende:fechaAprobacion', 'DOCUMENTO', 'TEXTO', NULL, 'APROBACION', TRUE, FALSE, 140, TRUE, 'system'),
  ('palabrasClave', 'Palabras clave', 'ende:palabrasClave', 'DOCUMENTO', 'LISTA', 'palabras-clave', 'METADATOS', TRUE, FALSE, 150, TRUE, 'system'),
  ('proyectosRelacionados', 'Proyectos relacionados', 'ende:proyectosRelacionados', 'DOCUMENTO', 'LISTA', NULL, 'METADATOS', TRUE, FALSE, 160, TRUE, 'system')
ON CONFLICT (clave) DO NOTHING;

-- ============================================================================
-- SEEDS IDEMPOTENTES — CAMPOS DE CARPETA / EXPEDIENTE (ende:fichaExpediente)
-- ============================================================================

INSERT INTO cat_campos_documento (
  clave, etiqueta, alfresco_propiedad, ambito, tipo_control, catalogo_fuente,
  grupo, visible_por_defecto, obligatorio_por_defecto, orden, activo, creado_por
) VALUES
  ('expCodigo', 'Código de proyecto / expediente', 'ende:expCodigo', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 10, TRUE, 'system'),
  ('expTipoProyecto', 'Tipo de proyecto', 'ende:expTipoProyecto', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 20, TRUE, 'system'),
  ('expResponsableUnidad', 'Unidad / Gerencia responsable', 'ende:expResponsableUnidad', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 30, TRUE, 'system'),
  ('expEstado', 'Estado de expediente', 'ende:expEstado', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 40, TRUE, 'system')
ON CONFLICT (clave) DO NOTHING;
