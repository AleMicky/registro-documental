-- Migración 033: niveles de confidencialidad cuya miniatura puede mostrarse
-- en grande (legible). El resto conserva la miniatura pequeña.
-- Idempotente.

INSERT INTO cat_parametros_repositorio
  (clave, valor, categoria, descripcion, creado_por)
VALUES
  ('MINIATURA_AMPLIA_NIVELES', 'PUBLICO,INTERNO,PUBLICA,INTERNA', 'DOCUMENTOS',
   'Códigos de confidencialidad, separados por coma, con vista previa grande en la cuadrícula', 'system')
ON CONFLICT (clave) DO NOTHING;
