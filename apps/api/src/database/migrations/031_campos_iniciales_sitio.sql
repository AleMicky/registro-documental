-- Migración 031: título pasa a estar catalogado como metadato y un sitio nuevo
-- nace con título, tipo documental, confidencialidad y descripción.
-- Idempotente.

INSERT INTO cat_campos_documento (
  clave, etiqueta, alfresco_propiedad, ambito, tipo_control, grupo,
  visible_por_defecto, obligatorio_por_defecto, orden, es_sistema, activo,
  creado_por
) VALUES (
  'titulo', 'Título documental', 'cm:title', 'DOCUMENTO', 'TEXTO', 'CLASIFICACION',
  TRUE, TRUE, 5, TRUE, TRUE, 'system'
)
ON CONFLICT (clave) DO NOTHING;

-- Solo si el parámetro conserva el valor de la migración 028.
UPDATE cat_parametros_repositorio
SET valor = 'titulo,tipoDocumental,confidencialidad,descripcion',
    updated_at = NOW()
WHERE clave = 'SITIO_CAMPOS_INICIALES' AND valor = 'descripcion';
