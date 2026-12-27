-- Migración 028: un sitio nuevo nace sin campos adicionales y con un formato de
-- código que no depende de ellos. Ambos valores se cambian desde Catálogos.
-- Idempotente.

INSERT INTO cat_esquemas_codificacion (
  codigo, nombre, descripcion, separador, digitos_correlativo,
  prefijo_revision, digitos_revision, segmentos, es_predeterminado, activo,
  creado_por
) VALUES (
  'SIMPLE',
  'Código simple',
  'Institución - Tipo documental - Correlativo - Revisión',
  '-',
  3,
  'RV',
  2,
  '[
    {"orden":1,"tipo":"PREFIJO_FIJO","etiqueta":"Institución","valorFijo":"EC","usaEnCorrelativo":false,"obligatorio":true},
    {"orden":2,"tipo":"METADATO","etiqueta":"Tipo documental","campoClave":"tipoDocumental","usaEnCorrelativo":true,"obligatorio":true},
    {"orden":3,"tipo":"CORRELATIVO","etiqueta":"Correlativo","usaEnCorrelativo":false,"obligatorio":true},
    {"orden":4,"tipo":"REVISION","etiqueta":"Revisión","usaEnCorrelativo":false,"obligatorio":true}
  ]'::jsonb,
  FALSE,
  TRUE,
  'system'
)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO cat_parametros_repositorio (clave, valor, categoria, descripcion, creado_por)
VALUES
  ('SITIO_CAMPOS_INICIALES', 'descripcion', 'SITIOS', 'Claves de campo (separadas por coma) con las que nace un sitio nuevo', 'system'),
  ('SITIO_ESQUEMA_INICIAL', 'SIMPLE', 'SITIOS', 'Código del formato de codificación asignado a un sitio nuevo', 'system')
ON CONFLICT (clave) DO NOTHING;
