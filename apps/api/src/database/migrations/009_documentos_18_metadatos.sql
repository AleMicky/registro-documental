-- Migración 009: 18 Metadatos ENDE CORANI, codificación EC-PRY-...-RVXX y adjuntos/copia de consulta
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

ALTER TABLE IF EXISTS documentos
  ADD COLUMN IF NOT EXISTS codigo_base VARCHAR(80) NULL,
  ADD COLUMN IF NOT EXISTS revision VARCHAR(10) NOT NULL DEFAULT 'RV00',
  ADD COLUMN IF NOT EXISTS codigo_origen VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS especialidad_codigo VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS etapa_codigo VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS fecha_documento DATE NULL,
  ADD COLUMN IF NOT EXISTS fecha_no_identificada BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS fecha_ultima_revision TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS fecha_aprobacion TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS responsable VARCHAR(160) NULL,
  ADD COLUMN IF NOT EXISTS elaboro VARCHAR(200) NULL,
  ADD COLUMN IF NOT EXISTS reviso JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS aprobo VARCHAR(160) NULL,
  ADD COLUMN IF NOT EXISTS evidencia_aprobacion TEXT NULL,
  ADD COLUMN IF NOT EXISTS formato_extension VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS palabras_clave JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS proyectos_relacionados JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS alfresco_consulta_node_id VARCHAR(128) NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_documentos_codigo_base_unique
  ON documentos (codigo_base)
  WHERE codigo_base IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documentos_especialidad ON documentos (especialidad_codigo);
CREATE INDEX IF NOT EXISTS idx_documentos_etapa ON documentos (etapa_codigo);
CREATE INDEX IF NOT EXISTS idx_documentos_revision ON documentos (revision);
CREATE INDEX IF NOT EXISTS idx_documentos_fecha_documento ON documentos (fecha_documento);
CREATE INDEX IF NOT EXISTS idx_documentos_palabras_clave_gin
  ON documentos USING GIN (palabras_clave);
CREATE INDEX IF NOT EXISTS idx_documentos_proyectos_rel_gin
  ON documentos USING GIN (proyectos_relacionados);

-- Tabla de adjuntos y copias de consulta vinculadas a un documento
CREATE TABLE IF NOT EXISTS documento_adjuntos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  documento_id UUID NOT NULL REFERENCES documentos (id) ON DELETE CASCADE,
  nombre_archivo VARCHAR(255) NOT NULL,
  formato_extension VARCHAR(20) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  tamano_bytes BIGINT NOT NULL DEFAULT 0,
  alfresco_node_id VARCHAR(128) NOT NULL UNIQUE,
  es_copia_consulta BOOLEAN NOT NULL DEFAULT FALSE,
  descripcion TEXT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documento_adjuntos_doc
  ON documento_adjuntos (documento_id, es_copia_consulta);
