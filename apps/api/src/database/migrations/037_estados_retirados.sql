-- Migración 037: los estados de retiro (solo lectura, sin nuevas revisiones)
-- pasan al catálogo, y se catalogan ACTIVO y ANULADO, que el código usaba
-- sin que existieran en él. Idempotente.

ALTER TABLE cat_estados_documentales
  ADD COLUMN IF NOT EXISTS es_retirado BOOLEAN NOT NULL DEFAULT FALSE;

-- ACTIVO queda solo para los documentos anteriores al flujo.
INSERT INTO cat_estados_documentales
  (codigo, nombre, descripcion, orden, color_variant)
VALUES
  ('ACTIVO', 'Activo', 'Registrado antes del flujo de aprobación', 11, 'secondary'),
  ('ANULADO', 'Anulado', 'Documento anulado, sin validez', 12, 'destructive')
ON CONFLICT DO NOTHING;

UPDATE cat_estados_documentales
SET es_retirado = TRUE, updated_at = NOW()
WHERE codigo IN ('ARCHIVADO', 'ANULADO') AND es_retirado = FALSE;
