-- Agrega campos de ficha documental (área y confidencialidad) a la tabla documentos
ALTER TABLE documentos
  ADD COLUMN IF NOT EXISTS area VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS confidencialidad VARCHAR(40) NULL;

CREATE INDEX IF NOT EXISTS idx_documentos_area ON documentos (area);
CREATE INDEX IF NOT EXISTS idx_documentos_confidencialidad ON documentos (confidencialidad);
