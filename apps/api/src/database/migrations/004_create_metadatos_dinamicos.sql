-- Migración 004: Metadatos dinámicos parametrizables por tipo documental y globales

ALTER TABLE documentos
  ADD COLUMN IF NOT EXISTS metadatos JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_documentos_metadatos_gin
  ON documentos USING GIN (metadatos);

CREATE TABLE IF NOT EXISTS cat_metadatos_campos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_documental_id UUID NULL REFERENCES cat_tipos_documentales (id) ON DELETE CASCADE,
  clave VARCHAR(64) NOT NULL,
  etiqueta VARCHAR(120) NOT NULL,
  descripcion VARCHAR(255) NULL,
  tipo_dato VARCHAR(30) NOT NULL DEFAULT 'TEXTO',
  opciones JSONB NOT NULL DEFAULT '[]'::jsonb,
  obligatorio BOOLEAN NOT NULL DEFAULT FALSE,
  filtrable BOOLEAN NOT NULL DEFAULT TRUE,
  visible_en_tabla BOOLEAN NOT NULL DEFAULT FALSE,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_metadatos_campos_tipo_id
  ON cat_metadatos_campos (tipo_documental_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_metadatos_global_clave
  ON cat_metadatos_campos (clave)
  WHERE tipo_documental_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cat_metadatos_tipo_clave
  ON cat_metadatos_campos (tipo_documental_id, clave)
  WHERE tipo_documental_id IS NOT NULL;

-- Seeds iniciales idempotentes (opcionales por defecto para no bloquear cargas previas)
INSERT INTO cat_metadatos_campos (
  tipo_documental_id, clave, etiqueta, descripcion, tipo_dato, opciones,
  obligatorio, filtrable, visible_en_tabla, orden, activo
) VALUES
  (NULL, 'gestion', 'Gestión / Año', 'Año fiscal o gestión institucional (ej. 2026)', 'NUMERO', '[]'::jsonb, FALSE, TRUE, TRUE, 1, TRUE),
  (NULL, 'hoja_ruta', 'N° Hoja de Ruta / Cite', 'Número de hoja de ruta o cite de origen', 'TEXTO', '[]'::jsonb, FALSE, TRUE, FALSE, 2, TRUE)
ON CONFLICT (clave) WHERE tipo_documental_id IS NULL DO NOTHING;

INSERT INTO cat_metadatos_campos (
  tipo_documental_id, clave, etiqueta, descripcion, tipo_dato, opciones,
  obligatorio, filtrable, visible_en_tabla, orden, activo
)
SELECT t.id, v.clave, v.etiqueta, v.descripcion, v.tipo_dato, v.opciones::jsonb,
       v.obligatorio, v.filtrable, v.visible_en_tabla, v.orden, TRUE
FROM cat_tipos_documentales t
JOIN (VALUES
  ('CONTRATO', 'numero_contrato', 'N° de Contrato', 'Identificador oficial del contrato', 'TEXTO', '[]', FALSE, TRUE, TRUE, 10),
  ('CONTRATO', 'contratista', 'Contratista / Proveedor', 'Razón social o nombre del proveedor', 'TEXTO', '[]', FALSE, TRUE, TRUE, 20),
  ('CONTRATO', 'monto', 'Monto adjudicado', 'Importe total del contrato', 'MONEDA', '[]', FALSE, FALSE, FALSE, 30),
  ('CONTRATO', 'fecha_vencimiento', 'Fecha de vencimiento', 'Fecha límite de vigencia contractual', 'FECHA', '[]', FALSE, TRUE, FALSE, 40),
  ('RESOLUCION', 'numero_resolucion', 'N° de Resolución', 'Numeración correlativa de la resolución', 'TEXTO', '[]', FALSE, TRUE, TRUE, 10),
  ('RESOLUCION', 'organo_emisor', 'Órgano emisor', 'Instancia que emite la resolución', 'SELECCION', '["Directorio","Gerencia General","Gerencia Administrativa","Gerencia Legal"]', FALSE, TRUE, TRUE, 20),
  ('RESOLUCION', 'fecha_emision', 'Fecha de emisión', 'Fecha oficial de suscripción', 'FECHA', '[]', FALSE, TRUE, FALSE, 30)
) AS v(tipo_codigo, clave, etiqueta, descripcion, tipo_dato, opciones, obligatorio, filtrable, visible_en_tabla, orden)
  ON t.codigo = v.tipo_codigo
ON CONFLICT (tipo_documental_id, clave) WHERE tipo_documental_id IS NOT NULL DO NOTHING;
