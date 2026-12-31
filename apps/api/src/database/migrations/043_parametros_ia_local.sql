-- Migración 043: sugerencia de metadatos con IA local (Ollama).
-- Nace desactivada: se enciende al tener Ollama instalado en el servidor.
-- Idempotente.

INSERT INTO cat_parametros_repositorio
  (clave, valor, categoria, descripcion, creado_por)
VALUES
  ('IA_HABILITADA', 'false', 'IA',
   'true para permitir que la IA local sugiera metadatos', 'system'),
  ('IA_MODELO', 'qwen3:4b', 'IA',
   'Modelo instalado en Ollama que lee los documentos', 'system'),
  ('IA_CONTEXTO_TOKENS', '8192', 'IA',
   'Tokens de contexto del modelo; más contexto usa más memoria', 'system'),
  ('IA_MAX_CARACTERES', '12000', 'IA',
   'Caracteres del documento que lee la IA; del resto solo se omite la parte central', 'system'),
  ('IA_CAMPOS_EXCLUIDOS',
   'codigo,estado,confidencialidad,responsable,aprobo,evidenciaAprobacion,proyectosRelacionados', 'IA',
   'Claves de campo, separadas por coma, que la IA nunca sugiere', 'system')
ON CONFLICT (clave) DO NOTHING;
