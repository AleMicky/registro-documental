-- Documentos antiguos usan 'RESERVADA'; se registra en el catálogo (inactivo, no
-- seleccionable) para que conserve la restricción de acceso sin quemarla en código.
INSERT INTO cat_niveles_confidencialidad
  (codigo, nombre, descripcion, orden, requiere_autorizacion_especial, color_variant, activo, creado_por)
VALUES
  ('RESERVADA', 'Reservada (heredado)', 'Nivel heredado con acceso limitado', 99, TRUE, 'destructive', FALSE, 'system')
ON CONFLICT DO NOTHING;
