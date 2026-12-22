-- Migración 012: Configuración de metadatos por carpeta del repositorio Alfresco
-- Permite definir valores por defecto y campos obligatorios para documentos por carpeta,
-- con herencia opcional hacia subcarpetas.
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

CREATE TABLE IF NOT EXISTS repo_carpeta_metadatos_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alfresco_node_id VARCHAR(120) NOT NULL UNIQUE,
  alfresco_path TEXT NULL,
  nombre_carpeta VARCHAR(255) NULL,
  heredar_a_subcarpetas BOOLEAN NOT NULL DEFAULT TRUE,
  default_tipo_documental VARCHAR(80) NULL,
  default_especialidad_codigo VARCHAR(40) NULL,
  default_etapa_codigo VARCHAR(40) NULL,
  default_confidencialidad VARCHAR(40) NULL,
  default_estado VARCHAR(40) NULL,
  default_responsable VARCHAR(160) NULL,
  default_palabras_clave JSONB NOT NULL DEFAULT '[]'::jsonb,
  campos_obligatorios JSONB NOT NULL DEFAULT '[]'::jsonb,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_repo_carpeta_metadatos_node_id
  ON repo_carpeta_metadatos_config (alfresco_node_id);
