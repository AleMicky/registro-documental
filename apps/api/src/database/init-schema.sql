-- Esquema inicial para PostgreSQL 17 (registro_documental)
-- Ejecutar con:
--   psql -h localhost -p 5434 -U registro_app -d registro_documental -f apps/api/src/database/init-schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS expedientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(80) NOT NULL UNIQUE,
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT NULL,
  estado VARCHAR(30) NOT NULL DEFAULT 'BORRADOR',
  alfresco_folder_id VARCHAR(128) NULL UNIQUE,
  alfresco_path VARCHAR(500) NULL,
  creado_por VARCHAR(120) NOT NULL,
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expedientes_estado ON expedientes (estado);
CREATE INDEX IF NOT EXISTS idx_expedientes_created_at ON expedientes (created_at DESC);

CREATE TABLE IF NOT EXISTS documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NULL REFERENCES expedientes (id) ON DELETE SET NULL,
  codigo VARCHAR(80) NULL UNIQUE,
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT NULL,
  tipo_documental VARCHAR(100) NULL,
  area VARCHAR(120) NULL,
  confidencialidad VARCHAR(40) NULL,
  nombre_archivo VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  tamano_bytes BIGINT NOT NULL DEFAULT 0,
  alfresco_node_id VARCHAR(128) NOT NULL UNIQUE,
  alfresco_path VARCHAR(500) NULL,
  version_label VARCHAR(20) NOT NULL DEFAULT '1.0',
  estado VARCHAR(30) NOT NULL DEFAULT 'ACTIVO',
  metadatos JSONB NOT NULL DEFAULT '{}'::jsonb,
  creado_por VARCHAR(120) NOT NULL,
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documentos_expediente_id ON documentos (expediente_id);
CREATE INDEX IF NOT EXISTS idx_documentos_tipo_documental ON documentos (tipo_documental);
CREATE INDEX IF NOT EXISTS idx_documentos_estado ON documentos (estado);
CREATE INDEX IF NOT EXISTS idx_documentos_created_at ON documentos (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documentos_metadatos_gin ON documentos USING GIN (metadatos);

CREATE TABLE IF NOT EXISTS auditoria_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario VARCHAR(120) NOT NULL,
  accion VARCHAR(80) NOT NULL,
  recurso_tipo VARCHAR(60) NOT NULL,
  recurso_id VARCHAR(128) NULL,
  recurso_nombre VARCHAR(255) NULL,
  detalle JSONB NULL,
  ip VARCHAR(64) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auditoria_logs_created_at ON auditoria_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_logs_usuario ON auditoria_logs (usuario);
CREATE INDEX IF NOT EXISTS idx_auditoria_logs_accion ON auditoria_logs (accion);
CREATE INDEX IF NOT EXISTS idx_auditoria_logs_recurso_tipo ON auditoria_logs (recurso_tipo);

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

CREATE TABLE IF NOT EXISTS cat_plantillas_carpetas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(120) NOT NULL UNIQUE,
  descripcion TEXT NULL,
  estructura JSONB NOT NULL DEFAULT '[]'::jsonb,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cat_metadatos_campos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_documental_id UUID NULL REFERENCES cat_tipos_documentales (id) ON DELETE CASCADE,
  clave VARCHAR(64) NOT NULL,
  etiqueta VARCHAR(120) NOT NULL,
  descripcion VARCHAR(255) NULL,
  tipo_dato VARCHAR(30) NOT NULL DEFAULT 'TEXTO',
  opciones JSONB NOT NULL DEFAULT '[]'::jsonb,
  obligatorio BOOLEAN NOT NULL DEFAULT FALSE,
  filtrable BOOLEAN NOT NULL DEFAULT TRUE,
  visible_en_tabla BOOLEAN NOT NULL DEFAULT FALSE,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_metadatos_campos_tipo_id
  ON cat_metadatos_campos (tipo_documental_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_metadatos_global_clave
  ON cat_metadatos_campos (clave)
  WHERE tipo_documental_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_metadatos_tipo_clave
  ON cat_metadatos_campos (tipo_documental_id, clave)
  WHERE tipo_documental_id IS NOT NULL;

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
