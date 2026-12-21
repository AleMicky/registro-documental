-- Migración 006: Eliminar catálogo de áreas (cat_areas) y referencia area_id en series correlativas

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'cat_correlativos_series'
      AND column_name = 'area_id'
  ) THEN
    -- Eliminar series específicas por área para evitar colisiones al quitar area_id del índice único
    DELETE FROM cat_correlativos_series WHERE area_id IS NOT NULL;
  END IF;
END $$;

DROP INDEX IF EXISTS uq_cat_correlativos_ambito;

ALTER TABLE IF EXISTS cat_correlativos_series
  DROP COLUMN IF EXISTS area_id;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_correlativos_ambito
  ON cat_correlativos_series (entidad, tipo_documental_id)
  NULLS NOT DISTINCT;

DROP TABLE IF EXISTS cat_areas CASCADE;
