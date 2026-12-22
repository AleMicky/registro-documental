-- Migración 016: Opciones personalizadas, placeholder y descripción en cat_campos_documento
-- Permite definir campos dinámicos de tipo SELECCION, SELECCION_MULTIPLE, NUMERO, BOOLEANO,
-- FECHA, LISTA, TEXTO, TEXTAREA y SELECT_CATALOGO sincronizados con Alfresco CMM.

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS opciones JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS placeholder VARCHAR(160) NULL;

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS descripcion VARCHAR(255) NULL;
