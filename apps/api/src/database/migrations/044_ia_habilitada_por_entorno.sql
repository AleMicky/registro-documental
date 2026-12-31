-- Migración 044: la IA local se activa con IA_HABILITADA en el .env de la API.
-- Se quita el parámetro para no tener dos interruptores. Idempotente.

DELETE FROM cat_parametros_repositorio WHERE clave = 'IA_HABILITADA';
