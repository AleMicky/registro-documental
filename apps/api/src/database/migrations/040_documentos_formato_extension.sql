-- Migración 040: la extensión pasa a calcularse siempre desde el nombre del
-- archivo. Corrige las fichas cuyo archivo cambió de formato al versionarse.
-- Idempotente.

UPDATE documentos d
SET formato_extension = n.extension
FROM (
  SELECT id,
    LEFT(UPPER(SUBSTRING(TRIM(nombre_archivo) FROM '^.+[.]([^.]+)$')), 20)
      AS extension
  FROM documentos
) n
WHERE n.id = d.id AND d.formato_extension IS DISTINCT FROM n.extension;

CREATE INDEX IF NOT EXISTS idx_documentos_formato_extension
  ON documentos (formato_extension);
