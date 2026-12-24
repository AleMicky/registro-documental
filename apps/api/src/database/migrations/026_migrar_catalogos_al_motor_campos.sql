-- Migración 026: especialidades, etapas y palabras clave pasan a ser opciones del
-- motor de formularios. Las tablas antiguas se conservan como respaldo.
-- El código de la opción es el valor que ya guardan los documentos.

INSERT INTO cat_campo_opciones (campo_id, site_id, codigo, valor)
SELECT c.id, e.site_id, e.codigo, left(e.nombre, 160)
FROM cat_especialidades e
JOIN cat_campos_documento c ON c.clave = 'especialidadCodigo'
WHERE e.activo
ORDER BY e.orden, e.nombre
ON CONFLICT DO NOTHING;

INSERT INTO cat_campo_opciones (campo_id, site_id, codigo, valor)
SELECT c.id, e.site_id, e.codigo, left(e.nombre, 160)
FROM cat_etapas e
JOIN cat_campos_documento c ON c.clave = 'etapaCodigo'
WHERE e.activo
ORDER BY e.orden, e.nombre
ON CONFLICT DO NOTHING;

INSERT INTO cat_campo_opciones (campo_id, site_id, codigo, valor)
SELECT c.id, p.site_id,
       left(replace(replace(p.nombre_normalizado, ',', ' '), '|', ' '), 60),
       left(p.nombre_normalizado, 160)
FROM cat_palabras_clave p
JOIN cat_campos_documento c ON c.clave = 'palabrasClave'
WHERE p.activo AND p.estado = 'ACTIVO'
ORDER BY p.nombre_normalizado
ON CONFLICT DO NOTHING;

INSERT INTO cat_campo_atributos (campo_id, etiqueta)
SELECT c.id, a.nombre
FROM cat_campos_documento c
CROSS JOIN (VALUES ('Sinónimos'), ('Categoría')) AS a(nombre)
WHERE c.clave = 'palabrasClave'
ON CONFLICT DO NOTHING;

INSERT INTO cat_campo_opcion_atributos (opcion_id, atributo_id, valor)
SELECT o.id, a.id, left(x.valor, 255)
FROM cat_palabras_clave p
JOIN cat_campos_documento c ON c.clave = 'palabrasClave'
JOIN cat_campo_opciones o
  ON o.campo_id = c.id
 AND COALESCE(o.site_id, '') = COALESCE(p.site_id, '')
 AND o.codigo = left(replace(replace(p.nombre_normalizado, ',', ' '), '|', ' '), 60)
CROSS JOIN LATERAL (VALUES
  ('Categoría', p.categoria),
  ('Sinónimos', (SELECT string_agg(s, ', ') FROM jsonb_array_elements_text(p.sinonimos) AS s))
) AS x(etiqueta, valor)
JOIN cat_campo_atributos a ON a.campo_id = c.id AND a.etiqueta = x.etiqueta
WHERE x.valor IS NOT NULL AND x.valor <> ''
ON CONFLICT DO NOTHING;

UPDATE cat_campos_documento
SET tipo_control = CASE WHEN clave = 'palabrasClave'
                        THEN 'SELECCION_MULTIPLE' ELSE 'SELECCION' END,
    catalogo_fuente = NULL,
    updated_at = NOW()
WHERE clave IN ('especialidadCodigo', 'etapaCodigo', 'palabrasClave');
