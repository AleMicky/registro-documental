-- Migración 039: vuelve a catalogar el campo "confidencialidad", que los
-- sitios nuevos piden en SITIO_CAMPOS_INICIALES. Idempotente.

INSERT INTO cat_campos_documento (
  clave, etiqueta, alfresco_propiedad, ambito, tipo_control, catalogo_fuente,
  grupo, visible_por_defecto, obligatorio_por_defecto, orden, es_sistema,
  activo, creado_por
) VALUES (
  'confidencialidad', 'Confidencialidad', 'ende:confidencialidad', 'DOCUMENTO',
  'SELECT_CATALOGO', 'niveles-confidencialidad', 'CLASIFICACION', TRUE, FALSE,
  40, TRUE, TRUE, 'system'
)
ON CONFLICT (clave) DO UPDATE SET activo = TRUE, updated_at = NOW();
