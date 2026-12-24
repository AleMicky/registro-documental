-- Migración 025: las condiciones de opciones pueden depender de un tipo documental
-- del catálogo, sin moverlo al motor de opciones.
ALTER TABLE cat_campo_opcion_condiciones
  ADD COLUMN IF NOT EXISTS tipo_documental_id UUID NULL
    REFERENCES cat_tipos_documentales(id) ON DELETE CASCADE;

ALTER TABLE cat_campo_opcion_condiciones
  ALTER COLUMN opcion_padre_id DROP NOT NULL;

ALTER TABLE cat_campo_opcion_condiciones
  ADD CONSTRAINT ck_cat_campo_condicion_un_padre
  CHECK ((opcion_padre_id IS NULL) <> (tipo_documental_id IS NULL));

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_campo_condicion_tipo
  ON cat_campo_opcion_condiciones (opcion_id, tipo_documental_id);
