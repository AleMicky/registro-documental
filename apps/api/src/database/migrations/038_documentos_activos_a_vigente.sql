-- Migración 038: los documentos anteriores al flujo (ACTIVO) se dan por
-- vigentes y ACTIVO deja de usarse. No inventa aprobador ni fecha.
-- Después hay que reenviar las fichas: bun run --cwd apps/api alfresco:resync
-- Idempotente.

-- Rastro de cada documento convertido, para poder identificarlos.
INSERT INTO auditoria_logs
  (usuario, accion, recurso_tipo, recurso_id, recurso_nombre, detalle)
SELECT 'system', 'DOCUMENTO_ESTADO_MIGRADO', 'DOCUMENTO', id::text, titulo,
  jsonb_build_object(
    'estadoAnterior', 'ACTIVO',
    'estadoNuevo', 'VIGENTE',
    'revision', revision,
    'migracion', '038'
  )
FROM documentos
WHERE estado = 'ACTIVO';

UPDATE documento_revisiones r
SET es_vigente = FALSE, estado = 'SUSTITUIDO', updated_at = NOW()
FROM documentos d
WHERE d.id = r.documento_id AND d.estado = 'ACTIVO'
  AND r.es_vigente AND r.revision <> d.revision;

INSERT INTO documento_revisiones
  (documento_id, revision, alfresco_version_id, nombre_archivo, estado,
   responsable, es_vigente, creado_por)
SELECT id, revision, version_label, nombre_archivo, 'VIGENTE',
  responsable, TRUE, 'system'
FROM documentos
WHERE estado = 'ACTIVO'
ON CONFLICT (documento_id, revision)
DO UPDATE SET estado = 'VIGENTE', es_vigente = TRUE, updated_at = NOW();

UPDATE documentos
SET estado = 'VIGENTE', alfresco_sync_pendiente = TRUE, updated_at = NOW()
WHERE estado = 'ACTIVO';

ALTER TABLE documentos ALTER COLUMN estado DROP DEFAULT;

UPDATE cat_flujo_transiciones
SET activo = FALSE, updated_at = NOW()
WHERE estado_origen = 'ACTIVO' AND activo;

-- Se conserva inactivo para poder etiquetar el historial.
UPDATE cat_estados_documentales
SET activo = FALSE, updated_at = NOW()
WHERE codigo = 'ACTIVO' AND activo;

UPDATE repo_carpeta_metadatos_config
SET default_estado = NULL, updated_at = NOW()
WHERE default_estado = 'ACTIVO';
