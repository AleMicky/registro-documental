-- Migración 034: marca los documentos cuya ficha Alfresco rechazó, para
-- avisar en pantalla y permitir reintentar. Idempotente.

ALTER TABLE documentos
  ADD COLUMN IF NOT EXISTS alfresco_sync_pendiente BOOLEAN NOT NULL DEFAULT FALSE;
