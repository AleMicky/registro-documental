-- Migración 036: relaciones entre documentos y su catálogo de tipos.
-- PostgreSQL es la fuente de verdad; Alfresco recibe la asociación
-- ende:documentoRelacionado. Idempotente.

CREATE TABLE IF NOT EXISTS cat_tipos_relacion_documento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(80) NOT NULL,
  nombre_inverso VARCHAR(80) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO cat_tipos_relacion_documento (codigo, nombre, nombre_inverso)
VALUES
  ('REEMPLAZA', 'Reemplaza a', 'Reemplazado por'),
  ('RESPONDE', 'Responde a', 'Respondido por'),
  ('ANEXO', 'Es anexo de', 'Tiene como anexo')
ON CONFLICT (codigo) DO NOTHING;

CREATE TABLE IF NOT EXISTS documento_relaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  origen_id UUID NOT NULL REFERENCES documentos(id) ON DELETE CASCADE,
  destino_id UUID NOT NULL REFERENCES documentos(id) ON DELETE CASCADE,
  tipo_id UUID NOT NULL REFERENCES cat_tipos_relacion_documento(id),
  observacion VARCHAR(500) NULL,
  alfresco_sync_pendiente BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_documento_relaciones UNIQUE (origen_id, destino_id, tipo_id),
  CONSTRAINT ck_documento_relaciones_distintos CHECK (origen_id <> destino_id)
);

CREATE INDEX IF NOT EXISTS idx_documento_relaciones_destino
  ON documento_relaciones (destino_id);
