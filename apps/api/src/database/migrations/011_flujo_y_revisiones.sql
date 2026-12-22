-- Migración 011: Flujo de gestión documental parametrizable, revisiones RVXX e historial de responsables
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

-- 1. Transiciones parametrizables del flujo documental (cero transiciones quemadas)
CREATE TABLE IF NOT EXISTS cat_flujo_transiciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estado_origen VARCHAR(40) NOT NULL,
  estado_destino VARCHAR(40) NOT NULL,
  accion VARCHAR(80) NOT NULL,
  etiqueta VARCHAR(120) NOT NULL,
  requiere_comentario BOOLEAN NOT NULL DEFAULT FALSE,
  requiere_evidencia BOOLEAN NOT NULL DEFAULT FALSE,
  marca_aprobado BOOLEAN NOT NULL DEFAULT FALSE,
  marca_vigente BOOLEAN NOT NULL DEFAULT FALSE,
  permiso_requerido VARCHAR(40) NULL,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (estado_origen, estado_destino)
);

CREATE INDEX IF NOT EXISTS idx_cat_flujo_transiciones_origen
  ON cat_flujo_transiciones (estado_origen, activo, orden);

-- 2. Historial inmutable de revisiones documentales (RV00, RV01, RV02...)
CREATE TABLE IF NOT EXISTS documento_revisiones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  documento_id UUID NOT NULL REFERENCES documentos (id) ON DELETE CASCADE,
  revision VARCHAR(10) NOT NULL,
  alfresco_version_id VARCHAR(40) NULL,
  nombre_archivo VARCHAR(255) NOT NULL,
  estado VARCHAR(40) NOT NULL,
  motivo_cambio TEXT NULL,
  responsable VARCHAR(160) NULL,
  evidencia_aprobacion TEXT NULL,
  es_vigente BOOLEAN NOT NULL DEFAULT FALSE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (documento_id, revision)
);

CREATE INDEX IF NOT EXISTS idx_documento_revisiones_doc
  ON documento_revisiones (documento_id, created_at DESC);

-- 3. Bitácora de eventos y observaciones del flujo documental
CREATE TABLE IF NOT EXISTS documento_flujo_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  documento_id UUID NOT NULL REFERENCES documentos (id) ON DELETE CASCADE,
  revision VARCHAR(10) NOT NULL DEFAULT 'RV00',
  estado_anterior VARCHAR(40) NOT NULL,
  estado_nuevo VARCHAR(40) NOT NULL,
  accion VARCHAR(80) NOT NULL,
  comentario TEXT NULL,
  evidencia TEXT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documento_flujo_eventos_doc
  ON documento_flujo_eventos (documento_id, created_at DESC);

-- 4. Historial de cambios de responsable / custodio documental
CREATE TABLE IF NOT EXISTS documento_historial_responsables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  documento_id UUID NOT NULL REFERENCES documentos (id) ON DELETE CASCADE,
  responsable_anterior VARCHAR(160) NULL,
  responsable_nuevo VARCHAR(160) NOT NULL,
  motivo TEXT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documento_historial_resp_doc
  ON documento_historial_responsables (documento_id, created_at DESC);

-- ============================================================================
-- SEEDS IDEMPOTENTES DE TRANSICIONES (Paso 8 — Flujo ENDE CORANI)
-- ============================================================================

INSERT INTO cat_flujo_transiciones
  (estado_origen, estado_destino, accion, etiqueta, requiere_comentario, requiere_evidencia, marca_aprobado, marca_vigente, permiso_requerido, orden, creado_por)
VALUES
  ('BORRADOR', 'EN_REVISION', 'ENVIAR_REVISION', 'Enviar a revisión', FALSE, FALSE, FALSE, FALSE, 'MODIFICAR', 1, 'system'),
  ('ACTIVO', 'EN_REVISION', 'ENVIAR_REVISION', 'Enviar a revisión', FALSE, FALSE, FALSE, FALSE, 'MODIFICAR', 1, 'system'),
  ('EN_REVISION', 'OBSERVADO', 'OBSERVAR', 'Registrar observaciones', TRUE, FALSE, FALSE, FALSE, 'REVISAR', 2, 'system'),
  ('EN_REVISION', 'APROBADO', 'APROBAR', 'Aprobar documento', FALSE, TRUE, TRUE, FALSE, 'APROBAR', 3, 'system'),
  ('EN_REVISION', 'RECHAZADO', 'RECHAZAR', 'Rechazar documento', TRUE, FALSE, FALSE, FALSE, 'APROBAR', 4, 'system'),
  ('OBSERVADO', 'CORREGIDO', 'CORREGIR', 'Marcar como corregido', TRUE, FALSE, FALSE, FALSE, 'MODIFICAR', 5, 'system'),
  ('CORREGIDO', 'EN_REVISION', 'REENVIAR_REVISION', 'Reenviar a revisión', FALSE, FALSE, FALSE, FALSE, 'MODIFICAR', 6, 'system'),
  ('APROBADO', 'VIGENTE', 'PUBLICAR_VIGENTE', 'Publicar como vigente', FALSE, FALSE, FALSE, TRUE, 'APROBAR', 7, 'system'),
  ('VIGENTE', 'OBSOLETO', 'MARCAR_OBSOLETO', 'Declarar obsoleto', TRUE, FALSE, FALSE, FALSE, 'APROBAR', 8, 'system'),
  ('VIGENTE', 'ARCHIVADO', 'ARCHIVAR', 'Archivar documento', TRUE, FALSE, FALSE, FALSE, 'MODIFICAR', 9, 'system'),
  ('OBSOLETO', 'ARCHIVADO', 'ARCHIVAR', 'Archivar documento obsoleto', FALSE, FALSE, FALSE, FALSE, 'MODIFICAR', 10, 'system'),
  ('ACTIVO', 'VIGENTE', 'PUBLICAR_VIGENTE', 'Publicar como vigente', FALSE, FALSE, FALSE, TRUE, 'APROBAR', 11, 'system'),
  ('ACTIVO', 'OBSOLETO', 'MARCAR_OBSOLETO', 'Declarar obsoleto', TRUE, FALSE, FALSE, FALSE, 'APROBAR', 12, 'system'),
  ('ACTIVO', 'ARCHIVADO', 'ARCHIVAR', 'Archivar documento', FALSE, FALSE, FALSE, FALSE, 'MODIFICAR', 13, 'system')
ON CONFLICT (estado_origen, estado_destino) DO NOTHING;
