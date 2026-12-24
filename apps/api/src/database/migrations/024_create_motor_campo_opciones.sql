-- Migración 024: Motor de formularios dinámicos — opciones, atributos y condiciones.
-- No elimina datos: copia cat_campos_documento.opciones ("CODIGO|Valor") a la tabla nueva.

CREATE TABLE IF NOT EXISTS cat_campo_opciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campo_id UUID NOT NULL REFERENCES cat_campos_documento(id) ON DELETE CASCADE,
  site_id VARCHAR(120) NULL,
  codigo VARCHAR(60) NOT NULL,
  valor VARCHAR(160) NOT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_campo_opciones_codigo
  ON cat_campo_opciones (campo_id, COALESCE(site_id, ''), codigo);

CREATE TABLE IF NOT EXISTS cat_campo_atributos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campo_id UUID NOT NULL REFERENCES cat_campos_documento(id) ON DELETE CASCADE,
  etiqueta VARCHAR(120) NOT NULL,
  tipo VARCHAR(20) NOT NULL DEFAULT 'TEXTO',
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campo_id, etiqueta)
);

CREATE TABLE IF NOT EXISTS cat_campo_opcion_atributos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opcion_id UUID NOT NULL REFERENCES cat_campo_opciones(id) ON DELETE CASCADE,
  atributo_id UUID NOT NULL REFERENCES cat_campo_atributos(id) ON DELETE CASCADE,
  valor VARCHAR(255) NOT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (opcion_id, atributo_id)
);

CREATE TABLE IF NOT EXISTS cat_campo_opcion_condiciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opcion_id UUID NOT NULL REFERENCES cat_campo_opciones(id) ON DELETE CASCADE,
  opcion_padre_id UUID NOT NULL REFERENCES cat_campo_opciones(id) ON DELETE CASCADE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (opcion_id, opcion_padre_id)
);

INSERT INTO cat_campo_opciones (campo_id, codigo, valor)
SELECT c.id,
       left(split_part(o.texto, '|', 1), 60),
       left(CASE WHEN position('|' IN o.texto) > 0
                 THEN substr(o.texto, position('|' IN o.texto) + 1)
                 ELSE o.texto END, 160)
FROM cat_campos_documento c
CROSS JOIN LATERAL jsonb_array_elements_text(c.opciones) WITH ORDINALITY AS o(texto, n)
ON CONFLICT DO NOTHING;
