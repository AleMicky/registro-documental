-- Migración 010: Parametrización total (cero valores quemados) sincronizable con Alfresco
-- Catálogos de Estados Documentales, Niveles de Confidencialidad y Parámetros del Repositorio.
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

-- 1. Catálogo parametrizable de Estados Documentales
CREATE TABLE IF NOT EXISTS cat_estados_documentales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion TEXT NULL,
  orden INT NOT NULL DEFAULT 0,
  es_inicial BOOLEAN NOT NULL DEFAULT FALSE,
  es_vigente BOOLEAN NOT NULL DEFAULT FALSE,
  bloquea_edicion BOOLEAN NOT NULL DEFAULT FALSE,
  color_variant VARCHAR(30) NOT NULL DEFAULT 'secondary',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_estados_doc_activo_orden
  ON cat_estados_documentales (activo, orden);

-- 2. Catálogo parametrizable de Niveles de Confidencialidad
CREATE TABLE IF NOT EXISTS cat_niveles_confidencialidad (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion TEXT NULL,
  orden INT NOT NULL DEFAULT 0,
  requiere_autorizacion_especial BOOLEAN NOT NULL DEFAULT FALSE,
  color_variant VARCHAR(30) NOT NULL DEFAULT 'secondary',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_confidencialidad_activo_orden
  ON cat_niveles_confidencialidad (activo, orden);

-- 3. Parámetros generales del Repositorio (prefijos de código, dígitos, aspectos Alfresco)
CREATE TABLE IF NOT EXISTS cat_parametros_repositorio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clave VARCHAR(80) NOT NULL UNIQUE,
  valor VARCHAR(255) NOT NULL,
  categoria VARCHAR(60) NOT NULL DEFAULT 'GENERAL',
  descripcion TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_parametros_categoria
  ON cat_parametros_repositorio (categoria, clave);

-- ============================================================================
-- SEEDS IDEMPOTENTES
-- ============================================================================

INSERT INTO cat_estados_documentales
  (codigo, nombre, descripcion, orden, es_inicial, es_vigente, bloquea_edicion, color_variant, creado_por)
VALUES
  ('BORRADOR', 'Borrador', 'Documento en elaboración', 1, TRUE, FALSE, FALSE, 'secondary', 'system'),
  ('EN_REVISION', 'En revisión', 'Documento remitido para revisión técnica', 2, FALSE, FALSE, FALSE, 'outline', 'system'),
  ('OBSERVADO', 'Observado', 'Documento que requiere correcciones', 3, FALSE, FALSE, FALSE, 'destructive', 'system'),
  ('CORREGIDO', 'Corregido', 'Documento modificado para atender observaciones', 4, FALSE, FALSE, FALSE, 'outline', 'system'),
  ('APROBADO', 'Aprobado', 'Documento formalmente aprobado con evidencia', 5, FALSE, FALSE, TRUE, 'default', 'system'),
  ('VIGENTE', 'Vigente', 'Documento válido para aplicación o consulta oficial', 6, FALSE, TRUE, TRUE, 'default', 'system'),
  ('SUSTITUIDO', 'Sustituido', 'Documento reemplazado por una revisión posterior', 7, FALSE, FALSE, TRUE, 'secondary', 'system'),
  ('OBSOLETO', 'Obsoleto', 'Documento que ya no debe utilizarse como referencia vigente', 8, FALSE, FALSE, TRUE, 'destructive', 'system'),
  ('RECHAZADO', 'Rechazado', 'Documento no aceptado por la instancia competente', 9, FALSE, FALSE, TRUE, 'destructive', 'system'),
  ('ARCHIVADO', 'Archivado', 'Documento conservado para consulta histórica o administrativa', 10, FALSE, FALSE, TRUE, 'secondary', 'system')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO cat_niveles_confidencialidad
  (codigo, nombre, descripcion, orden, requiere_autorizacion_especial, color_variant, creado_por)
VALUES
  ('PUBLICO', 'Público', 'Información autorizada para difusión pública', 1, FALSE, 'outline', 'system'),
  ('INTERNO', 'Interno', 'Información destinada al uso institucional del personal autorizado', 2, FALSE, 'secondary', 'system'),
  ('CONFIDENCIAL', 'Confidencial', 'Información de acceso restringido a usuarios o grupos autorizados', 3, FALSE, 'default', 'system'),
  ('RESTRINGIDO', 'Restringido', 'Información de acceso limitado a personas expresamente autorizadas', 4, TRUE, 'destructive', 'system')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO cat_parametros_repositorio (clave, valor, categoria, descripcion, creado_por)
VALUES
  ('INSTITUCION_PREFIJO', 'EC', 'CODIFICACION', 'Prefijo institucional en el código documental', 'system'),
  ('PROYECTO_PREFIJO', 'PRY', 'CODIFICACION', 'Prefijo de proyectos en el registro maestro', 'system'),
  ('PROYECTO_CORRELATIVO_DIGITOS', '3', 'CODIFICACION', 'Cantidad de dígitos del correlativo de proyectos (ej. 001)', 'system'),
  ('DOCUMENTO_CORRELATIVO_DIGITOS', '3', 'CODIFICACION', 'Cantidad de dígitos del correlativo de documentos (ej. 001)', 'system'),
  ('REVISION_PREFIJO', 'RV', 'CODIFICACION', 'Prefijo para revisiones documentales (ej. RV00)', 'system'),
  ('REVISION_DIGITOS', '2', 'CODIFICACION', 'Cantidad de dígitos de revisión (ej. 00, 01)', 'system'),
  ('ALFRESCO_ASPECT_DOCUMENTO', 'ende:fichaDocumental', 'ALFRESCO', 'Aspecto personalizado de Alfresco para fichas documentales', 'system'),
  ('ALFRESCO_ASPECT_PROYECTO', 'ende:fichaExpediente', 'ALFRESCO', 'Aspecto personalizado de Alfresco para proyectos/expedientes', 'system'),
  ('PALABRAS_CLAVE_MIN', '3', 'METADATOS', 'Cantidad mínima recomendada de palabras clave por documento', 'system'),
  ('PALABRAS_CLAVE_MAX', '8', 'METADATOS', 'Cantidad máxima recomendada de palabras clave por documento', 'system')
ON CONFLICT (clave) DO NOTHING;
