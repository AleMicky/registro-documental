-- Migración 042: busca rápido quién cambió por última vez una carpeta o archivo
-- de Alfresco. La aplicación funciona sin este índice, pero más lento.
-- Idempotente.

CREATE INDEX IF NOT EXISTS idx_auditoria_logs_nodos_modificados
  ON auditoria_logs USING GIN ((detalle -> 'nodosModificados'));
