-- Migración 014: Agregar columna ambito (DOCUMENTO / CARPETA) a cat_campos_documento
-- y registrar los campos parametrizables de carpeta/expediente mapeados a Alfresco.
-- Idempotente y compatible hacia atrás.

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS ambito VARCHAR(30) NOT NULL DEFAULT 'DOCUMENTO';

DROP INDEX IF EXISTS idx_cat_campos_doc_activo_orden;
CREATE INDEX IF NOT EXISTS idx_cat_campos_doc_activo_orden
  ON cat_campos_documento (ambito, activo, orden);

INSERT INTO cat_campos_documento (
  clave, etiqueta, alfresco_propiedad, ambito, tipo_control, catalogo_fuente,
  grupo, visible_por_defecto, obligatorio_por_defecto, orden, activo, creado_por
) VALUES
  ('expCodigo', 'Código de proyecto / expediente', 'ende:expCodigo', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 10, TRUE, 'system'),
  ('expTipoProyecto', 'Tipo de proyecto', 'ende:expTipoProyecto', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 20, TRUE, 'system'),
  ('expResponsableUnidad', 'Unidad / Gerencia responsable', 'ende:expResponsableUnidad', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 30, TRUE, 'system'),
  ('expEstado', 'Estado de expediente', 'ende:expEstado', 'CARPETA', 'TEXTO', NULL, 'EXPEDIENTE', TRUE, FALSE, 40, TRUE, 'system')
ON CONFLICT (clave) DO UPDATE
  SET ambito = EXCLUDED.ambito
  WHERE cat_campos_documento.ambito <> EXCLUDED.ambito;
