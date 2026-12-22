-- Migración 015: Soporte completo de metadatos dinámicos en documentos
-- y parámetros del Custom Model Manager (CMM) de Alfresco (cero valores quemados).

ALTER TABLE documentos
  ADD COLUMN IF NOT EXISTS metadatos_extra JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_documentos_metadatos_extra_gin
  ON documentos USING GIN (metadatos_extra);

ALTER TABLE cat_campos_documento
  ADD COLUMN IF NOT EXISTS es_sistema BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE cat_campos_documento
SET es_sistema = TRUE
WHERE clave IN (
  'tipoDocumental',
  'especialidadCodigo',
  'etapaCodigo',
  'confidencialidad',
  'estado',
  'codigo',
  'codigoOrigen',
  'descripcion',
  'fechaDocumento',
  'responsable',
  'elaboro',
  'reviso',
  'aprobo',
  'evidenciaAprobacion',
  'palabrasClave',
  'proyectosRelacionados',
  'expCodigo',
  'expTipoProyecto',
  'expResponsableUnidad',
  'expEstado'
);

-- Parámetros del modelo dinámico CMM en Alfresco (100% configurables desde BD)
INSERT INTO cat_parametros_repositorio (clave, valor, categoria, descripcion, creado_por)
VALUES
  ('ALFRESCO_CMM_MODEL_NAME', 'endeDinamico', 'ALFRESCO', 'Nombre del Custom Model en Alfresco CMM para campos dinámicos', 'system'),
  ('ALFRESCO_CMM_NAMESPACE_URI', 'http://www.endeandina.bo/model/dinamico/1.0', 'ALFRESCO', 'Namespace URI del Custom Model dinámico en Alfresco', 'system'),
  ('ALFRESCO_CMM_PREFIX', 'endedin', 'ALFRESCO', 'Prefijo de propiedades del Custom Model dinámico en Alfresco', 'system'),
  ('ALFRESCO_CMM_ASPECT_DOCUMENTO', 'endedin:metadatosExtraDocumento', 'ALFRESCO', 'Aspecto CMM en Alfresco para campos dinámicos de documentos', 'system'),
  ('ALFRESCO_CMM_ASPECT_CARPETA', 'endedin:metadatosExtraCarpeta', 'ALFRESCO', 'Aspecto CMM en Alfresco para campos dinámicos de carpetas', 'system')
ON CONFLICT (clave) DO NOTHING;
