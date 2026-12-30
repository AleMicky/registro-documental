-- Migración 041: otros nombres de cada tipo documental, separados por comas.
-- El buscador los reconoce igual que el nombre. Idempotente.

ALTER TABLE cat_tipos_documentales
  ADD COLUMN IF NOT EXISTS sinonimos VARCHAR(500) NULL;
