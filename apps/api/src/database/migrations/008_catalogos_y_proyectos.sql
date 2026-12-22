-- Migración 008: Catálogos controlados ENDE CORANI, Registro Maestro de Proyectos,
-- correlativos sin reutilización y plantillas institucionales.
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

-- 1. Catálogo de Especialidades
CREATE TABLE IF NOT EXISTS cat_especialidades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL UNIQUE,
  descripcion TEXT NULL,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_especialidades_activo_orden
  ON cat_especialidades (activo, orden, nombre);

-- 2. Catálogo de Etapas del Proyecto
CREATE TABLE IF NOT EXISTS cat_etapas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL UNIQUE,
  descripcion TEXT NULL,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_etapas_activo_orden
  ON cat_etapas (activo, orden, codigo);

-- 3. Catálogo de Palabras Clave (con categorías y sinónimos)
CREATE TABLE IF NOT EXISTS cat_palabras_clave (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre_normalizado VARCHAR(120) NOT NULL UNIQUE,
  categoria VARCHAR(80) NOT NULL,
  sinonimos JSONB NOT NULL DEFAULT '[]'::jsonb,
  estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO',
  observaciones TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_palabras_clave_categoria
  ON cat_palabras_clave (categoria, activo, nombre_normalizado);
CREATE INDEX IF NOT EXISTS idx_cat_palabras_clave_sinonimos_gin
  ON cat_palabras_clave USING GIN (sinonimos);

-- 4. Catálogo de Formatos de Archivo Autorizados
CREATE TABLE IF NOT EXISTS cat_formatos_archivo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  categoria VARCHAR(80) NOT NULL,
  extension VARCHAR(20) NOT NULL UNIQUE,
  mime_type VARCHAR(150) NULL,
  visualizable_web BOOLEAN NOT NULL DEFAULT FALSE,
  descripcion TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_formatos_archivo_categoria
  ON cat_formatos_archivo (categoria, activo, extension);

-- 5. Matriz Maestra de Codificación Documental
CREATE TABLE IF NOT EXISTS cat_matriz_codificacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segmento VARCHAR(60) NOT NULL,
  codigo VARCHAR(40) NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  regla_aplicacion TEXT NOT NULL,
  responsable VARCHAR(120) NOT NULL,
  vigente BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_aprobacion DATE NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (segmento, codigo)
);

CREATE INDEX IF NOT EXISTS idx_cat_matriz_codificacion_segmento
  ON cat_matriz_codificacion (segmento, vigente);

-- 6. Correlativos atómicos sin reutilización
CREATE TABLE IF NOT EXISTS correlativos_proyectos (
  prefijo VARCHAR(10) PRIMARY KEY,
  ultimo_numero INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS correlativos_documentos (
  proyecto_codigo VARCHAR(20) NOT NULL,
  etapa_codigo VARCHAR(20) NOT NULL,
  especialidad_codigo VARCHAR(20) NOT NULL,
  tipo_documental_codigo VARCHAR(20) NOT NULL,
  ultimo_numero INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (
    proyecto_codigo,
    etapa_codigo,
    especialidad_codigo,
    tipo_documental_codigo
  )
);

-- 7. Evolución de expedientes -> Registro Maestro de Proyectos
ALTER TABLE IF EXISTS expedientes
  ADD COLUMN IF NOT EXISTS tipo_proyecto VARCHAR(80) NULL,
  ADD COLUMN IF NOT EXISTS responsable_unidad VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS plantilla_carpeta_id UUID NULL
    REFERENCES cat_plantillas_carpetas (id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS proyectos_historial_nombres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes (id) ON DELETE CASCADE,
  nombre_anterior VARCHAR(255) NOT NULL,
  nombre_nuevo VARCHAR(255) NOT NULL,
  motivo TEXT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proyectos_historial_nombres_exp
  ON proyectos_historial_nombres (expediente_id, created_at DESC);

CREATE TABLE IF NOT EXISTS proyectos_relacionados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proyecto_id UUID NOT NULL REFERENCES expedientes (id) ON DELETE CASCADE,
  proyecto_relacionado_id UUID NOT NULL REFERENCES expedientes (id) ON DELETE CASCADE,
  tipo_relacion VARCHAR(60) NULL,
  descripcion TEXT NULL,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (proyecto_id, proyecto_relacionado_id),
  CHECK (proyecto_id <> proyecto_relacionado_id)
);

CREATE INDEX IF NOT EXISTS idx_proyectos_relacionados_proyecto
  ON proyectos_relacionados (proyecto_id);
CREATE INDEX IF NOT EXISTS idx_proyectos_relacionados_relacionado
  ON proyectos_relacionados (proyecto_relacionado_id);

-- ============================================================================
-- SEEDS IDEMPOTENTES (Catálogos oficiales ENDE CORANI)
-- ============================================================================

INSERT INTO correlativos_proyectos (prefijo, ultimo_numero)
VALUES ('PRY', 0)
ON CONFLICT (prefijo) DO NOTHING;

-- Especialidades (13 códigos oficiales)
INSERT INTO cat_especialidades (codigo, nombre, descripcion, orden, creado_por)
VALUES
  ('ARQ', 'Arquitectura', 'Diseño arquitectónico y distribución de ambientes', 1, 'system'),
  ('CIV', 'Ingeniería Civil', 'Estructuras, obras civiles y geotecnia aplicada', 2, 'system'),
  ('HID', 'Ingeniería Hidráulica', 'Obras hidráulicas, conducciones, tuberías de presión y embalses', 3, 'system'),
  ('GEO', 'Geología', 'Estudios geológicos, geotécnicos y estabilidad de macizos', 4, 'system'),
  ('TOP', 'Topografía', 'Cartografía, levantamientos topográficos y geodesia', 5, 'system'),
  ('HLG', 'Hidrología', 'Análisis hidrológicos, precipitaciones y caudales', 6, 'system'),
  ('COS', 'Ingeniería de Costos', 'Presupuestos, cómputos métricos y análisis de precios unitarios', 7, 'system'),
  ('ING', 'Ingeniería General', 'Documentación técnica multidisciplinaria o general', 8, 'system'),
  ('MEC', 'Ingeniería Mecánica', 'Equipos mecánicos, turbinas y sistemas auxiliares', 9, 'system'),
  ('ELE', 'Ingeniería Eléctrica', 'Sistemas eléctricos, subestaciones y líneas de transmisión', 10, 'system'),
  ('EME', 'Ingeniería Electromecánica', 'Equipamiento electromecánico de generación y control', 11, 'system'),
  ('AMB', 'Ingeniería Ambiental', 'Estudios ambientales, licencias y gestión socioambiental', 12, 'system'),
  ('OTR', 'Otros', 'Otras especialidades técnicas no listadas', 13, 'system')
ON CONFLICT (codigo) DO NOTHING;

-- Etapas del proyecto (14 códigos oficiales)
INSERT INTO cat_etapas (codigo, nombre, orden, creado_por)
VALUES
  ('ET01', 'Identificación y formulación', 1, 'system'),
  ('ET02', 'Prefactibilidad', 2, 'system'),
  ('ET03', 'Factibilidad', 3, 'system'),
  ('ET04', 'Diseño final', 4, 'system'),
  ('ET05', 'Ingeniería de detalle', 5, 'system'),
  ('ET06', 'Contratación y adjudicación', 6, 'system'),
  ('ET07', 'Ejecución de obras', 7, 'system'),
  ('ET08', 'Supervisión y fiscalización', 8, 'system'),
  ('ET09', 'Pruebas y puesta en marcha', 9, 'system'),
  ('ET10', 'Operación', 10, 'system'),
  ('ET11', 'Mantenimiento', 11, 'system'),
  ('ET12', 'Rehabilitación o ampliación', 12, 'system'),
  ('ET13', 'Cierre y recepción', 13, 'system'),
  ('ET14', 'Aplicación transversal', 14, 'system')
ON CONFLICT (codigo) DO NOTHING;

-- Tipos documentales ENDE CORANI (catálogo unificado alfabético)
INSERT INTO cat_tipos_documentales (codigo, nombre, prefijo_codigo, descripcion, plazo_retencion_anios, disposicion_final)
VALUES
  ('EST', 'Estudio técnico', 'EST', 'Estudios de prefactibilidad, factibilidad, diseño final o especializados', 20, 'CONSERVAR'),
  ('MEM', 'Memoria de cálculo', 'MEM', 'Memorias de cálculo y diseño de ingeniería', 20, 'CONSERVAR'),
  ('INF', 'Informe técnico', 'INF', 'Informes técnicos de especialidad', 15, 'CONSERVAR'),
  ('PLN', 'Plano', 'PLN', 'Planos técnicos de diseño y construcción', 20, 'CONSERVAR'),
  ('ESP', 'Especificación técnica', 'ESP', 'Especificaciones técnicas de obras y equipamiento', 15, 'CONSERVAR'),
  ('CMT', 'Cómputo métrico', 'CMT', 'Cómputos métricos y cantidades de obra', 10, 'ARCHIVAR'),
  ('PRE', 'Presupuesto', 'PRE', 'Presupuestos de obra e inversión', 10, 'ARCHIVAR'),
  ('APU', 'Análisis de precios unitarios', 'APU', 'Análisis de precios unitarios (APU)', 10, 'ARCHIVAR'),
  ('CRO', 'Cronograma', 'CRO', 'Cronogramas de ejecución y planificación', 10, 'ARCHIVAR'),
  ('MAN', 'Manual', 'MAN', 'Manuales técnicos generales', 20, 'CONSERVAR'),
  ('MANO', 'Manual de operación', 'MANO', 'Manuales de operación de centrales y equipos', 20, 'CONSERVAR'),
  ('MANM', 'Manual de mantenimiento', 'MANM', 'Manuales de mantenimiento preventivo y correctivo', 20, 'CONSERVAR'),
  ('PRO', 'Procedimiento', 'PRO', 'Procedimientos técnicos y de trabajo', 15, 'CONSERVAR'),
  ('PRT', 'Protocolo de pruebas', 'PRT', 'Protocolos y registros de pruebas de puesta en marcha', 20, 'CONSERVAR'),
  ('TER', 'Términos de referencia', 'TER', 'Términos de referencia (TDR) y DBC', 10, 'ARCHIVAR'),
  ('CON', 'Documento contractual', 'CON', 'Contratos, órdenes de cambio y adendas', 15, 'CONSERVAR'),
  ('SUP', 'Informe de supervisión', 'SUP', 'Informes de supervisión y fiscalización de obra', 15, 'CONSERVAR'),
  ('INFE', 'Informe de ejecución', 'INFE', 'Informes de avance y ejecución de obras', 15, 'CONSERVAR'),
  ('LAB', 'Informe de laboratorio', 'LAB', 'Ensayos e informes de laboratorio', 15, 'CONSERVAR'),
  ('AMB', 'Documento ambiental', 'AMB', 'Licencias, EEIA, PPM-PASA y documentos ambientales', 20, 'CONSERVAR'),
  ('ASB', 'Plano conforme a obra (As Built)', 'ASB', 'Planos As Built definitivos de obra ejecutada', 25, 'CONSERVAR'),
  ('ACT', 'Acta o certificado', 'ACT', 'Actas de recepción, conformidad o certificados', 15, 'CONSERVAR'),
  ('ADM', 'Documento administrativo', 'ADM', 'Documentación administrativa de proyecto', 10, 'ARCHIVAR'),
  ('COR', 'Correspondencia', 'COR', 'Cartas, notas y correspondencia oficial', 5, 'ARCHIVAR'),
  ('INFP', 'Informe principal', 'INFP', 'Informe principal consolidado del estudio o proyecto', 20, 'CONSERVAR'),
  ('REJ', 'Resumen ejecutivo', 'REJ', 'Resumen ejecutivo del proyecto', 20, 'CONSERVAR'),
  ('RFO', 'Reporte fotográfico', 'RFO', 'Registro y reporte fotográfico de obra o inspección', 15, 'CONSERVAR'),
  ('OTR', 'Otro', 'OTR', 'Otro tipo documental autorizado', 10, 'ARCHIVAR')
ON CONFLICT (codigo) DO NOTHING;

-- Formatos de archivo autorizados
INSERT INTO cat_formatos_archivo (categoria, extension, mime_type, visualizable_web, creado_por)
VALUES
  ('Documentos de texto', 'PDF', 'application/pdf', TRUE, 'system'),
  ('Documentos de texto', 'DOC', 'application/msword', FALSE, 'system'),
  ('Documentos de texto', 'DOCX', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', FALSE, 'system'),
  ('Documentos de texto', 'ODT', 'application/vnd.oasis.opendocument.text', FALSE, 'system'),
  ('Documentos de texto', 'TXT', 'text/plain', TRUE, 'system'),
  ('Documentos de texto', 'RTF', 'application/rtf', FALSE, 'system'),
  ('Hojas de cálculo', 'XLS', 'application/vnd.ms-excel', FALSE, 'system'),
  ('Hojas de cálculo', 'XLSX', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', FALSE, 'system'),
  ('Hojas de cálculo', 'ODS', 'application/vnd.oasis.opendocument.spreadsheet', FALSE, 'system'),
  ('Hojas de cálculo', 'CSV', 'text/csv', TRUE, 'system'),
  ('Presentaciones', 'PPT', 'application/vnd.ms-powerpoint', FALSE, 'system'),
  ('Presentaciones', 'PPTX', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', FALSE, 'system'),
  ('Presentaciones', 'ODP', 'application/vnd.oasis.opendocument.presentation', FALSE, 'system'),
  ('Planos CAD', 'DWG', 'image/vnd.dwg', FALSE, 'system'),
  ('Planos CAD', 'DXF', 'image/vnd.dxf', FALSE, 'system'),
  ('Documentación gráfica', 'JPG', 'image/jpeg', TRUE, 'system'),
  ('Documentación gráfica', 'JPEG', 'image/jpeg', TRUE, 'system'),
  ('Documentación gráfica', 'PNG', 'image/png', TRUE, 'system'),
  ('Documentación gráfica', 'TIFF', 'image/tiff', FALSE, 'system'),
  ('Documentación gráfica', 'BMP', 'image/bmp', TRUE, 'system'),
  ('Modelado y diseño', 'RVT', 'application/octet-stream', FALSE, 'system'),
  ('Modelado y diseño', 'IFC', 'application/x-step', FALSE, 'system'),
  ('Modelado y diseño', 'SKP', 'application/octet-stream', FALSE, 'system'),
  ('Información geográfica', 'SHP', 'application/octet-stream', FALSE, 'system'),
  ('Información geográfica', 'GPKG', 'application/geopackage+sqlite3', FALSE, 'system'),
  ('Información geográfica', 'KML', 'application/vnd.google-earth.kml+xml', FALSE, 'system'),
  ('Información geográfica', 'KMZ', 'application/vnd.google-earth.kmz', FALSE, 'system'),
  ('Información geográfica', 'GEOTIFF', 'image/tiff', FALSE, 'system'),
  ('Datos y modelos técnicos', 'XML', 'application/xml', TRUE, 'system'),
  ('Datos y modelos técnicos', 'JSON', 'application/json', TRUE, 'system'),
  ('Archivos comprimidos', 'ZIP', 'application/zip', FALSE, 'system'),
  ('Archivos comprimidos', '7Z', 'application/x-7z-compressed', FALSE, 'system'),
  ('Archivos comprimidos', 'RAR', 'application/vnd.rar', FALSE, 'system'),
  ('Audio y video', 'MP3', 'audio/mpeg', TRUE, 'system'),
  ('Audio y video', 'WAV', 'audio/wav', TRUE, 'system'),
  ('Audio y video', 'MP4', 'video/mp4', TRUE, 'system'),
  ('Audio y video', 'MOV', 'video/quicktime', FALSE, 'system')
ON CONFLICT (extension) DO NOTHING;

-- Palabras clave iniciales (7 categorías)
INSERT INTO cat_palabras_clave (codigo, nombre_normalizado, categoria, sinonimos, estado, creado_por)
VALUES
  ('KW-001', 'Central hidroeléctrica', 'Componentes técnicos', '["hidroelectrica","planta hidroelectrica","CH"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-002', 'Presa', 'Componentes técnicos', '["represa","dique"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-003', 'Embalse', 'Componentes técnicos', '["reservorio","vaso de almacenamiento"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-004', 'Túnel', 'Componentes técnicos', '["tunel de conduccion","galeria subterranea"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-005', 'Tubería de presión', 'Componentes técnicos', '["tuberia forzada","penstock"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-006', 'Casa de máquinas', 'Componentes técnicos', '["sala de maquinas","powerhouse"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-007', 'Turbina', 'Componentes técnicos', '["pelton","francis","kaplan"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-008', 'Generador', 'Componentes técnicos', '["unidad generadora","alternador"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-009', 'Subestación', 'Componentes técnicos', '["S/E","patio de llaves"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-010', 'Línea de transmisión', 'Componentes técnicos', '["LAT","linea electrica"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-011', 'Caudal', 'Temática técnica', '["caudales","escorrentia","flujo hidrico"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-012', 'Golpe de ariete', 'Temática técnica', '["transitorio hidraulico","sobrepresion"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-013', 'Geotecnia', 'Temática técnica', '["mecanica de suelos","mecanica de rocas"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-014', 'Estabilidad de taludes', 'Temática técnica', '["taludes","deslizamiento"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-015', 'Sedimentación', 'Temática técnica', '["sedimentos","arrastre de solidos"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-016', 'Costos de inversión', 'Temática técnica', '["CAPEX","inversion","presupuesto"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-017', 'Central Corani', 'Ubicación o instalación', '["Corani"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-018', 'Santa Isabel', 'Ubicación o instalación', '["CH Santa Isabel"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-019', 'San José I', 'Ubicación o instalación', '["CH San Jose I","SJI"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-020', 'San José II', 'Ubicación o instalación', '["CH San Jose II","SJII"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-021', 'Qollpana', 'Ubicación o instalación', '["Parque Eolico Qollpana"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-022', 'Estudio de factibilidad', 'Tipo de estudio o documento', '["factibilidad","TESA"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-023', 'Diseño final', 'Tipo de estudio o documento', '["EDTP","ingenieria basica avanzada"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-024', 'Ampliación', 'Finalidad', '["expansion","repotenciacion"]'::jsonb, 'ACTIVO', 'system'),
  ('KW-025', 'Rehabilitación', 'Finalidad', '["modernizacion","restauracion"]'::jsonb, 'ACTIVO', 'system')
ON CONFLICT (codigo) DO NOTHING;

-- Matriz Maestra de Codificación
INSERT INTO cat_matriz_codificacion (segmento, codigo, descripcion, regla_aplicacion, responsable, vigente, creado_por)
VALUES
  ('INSTITUCION', 'EC', 'ENDE CORANI S.A.', 'Prefijo institucional fijo en mayúsculas.', 'GPP / DTIC', TRUE, 'system'),
  ('PROYECTO', 'PRY-PPP', 'Identificador único del proyecto (3 dígitos)', 'Correlativo maestro permanente, no reutilizable.', 'Administrador Repositorio', TRUE, 'system'),
  ('ETAPA', 'ETEE', 'Etapa del ciclo de vida (ET01–ET14)', 'Código de catálogo cat_etapas; etapa principal en el código.', 'GPP', TRUE, 'system'),
  ('ESPECIALIDAD', 'ESP', 'Especialidad técnica predominante', 'Código de 3 letras del catálogo cat_especialidades.', 'GPP', TRUE, 'system'),
  ('TIPO_DOCUMENTAL', 'TD', 'Tipo documental controlado', 'Código de 3–4 letras del catálogo cat_tipos_documentales.', 'GPP', TRUE, 'system'),
  ('CORRELATIVO', 'NNN', 'Número correlativo de documento (001–999)', 'Asignado automáticamente por combinación proyecto+etapa+especialidad+tipo; nunca se reutiliza.', 'Sistema / DTIC', TRUE, 'system'),
  ('REVISION', 'RVXX', 'Identificador de revisión (RV00, RV01...)', 'Almacenado en campo separado; se concatena en el código visible y nombre de archivo.', 'Sistema / DTIC', TRUE, 'system')
ON CONFLICT (segmento, codigo) DO NOTHING;

-- Plantillas institucionales ENDE CORANI
INSERT INTO cat_plantillas_carpetas (nombre, descripcion, estructura)
VALUES
  (
    'Estructura Base Ciclo de Vida (10 Áreas)',
    'Estructura documental normalizada mínima por etapas del ciclo de vida del proyecto (Paso 3)',
    '[
      {"name":"01_Administracion_del_proyecto","title":"01. Administración del proyecto"},
      {"name":"02_Estudios_y_factibilidad","title":"02. Estudios y factibilidad"},
      {"name":"03_Ingenieria","title":"03. Ingeniería"},
      {"name":"04_Planos","title":"04. Planos"},
      {"name":"05_Presupuesto_y_costos","title":"05. Presupuesto y costos"},
      {"name":"06_Procesos_de_contratacion","title":"06. Procesos de contratación"},
      {"name":"07_Ejecucion","title":"07. Ejecución"},
      {"name":"08_Puesta_en_servicio","title":"08. Puesta en servicio"},
      {"name":"09_Cierre_del_proyecto","title":"09. Cierre del proyecto"},
      {"name":"10_Operacion_y_mantenimiento","title":"10. Operación y mantenimiento"}
    ]'::jsonb
  ),
  (
    'Proyecto a Diseño Final (ENDE Corani)',
    'Estructura de carpetas para Proyecto a Diseño Final con Memorias, Anexos y Planos por disciplina',
    '[
      {"name":"01_RESUMEN_EJECUTIVO","title":"RESUMEN EJECUTIVO"},
      {"name":"02_CARTOGRAFIA_Y_TOPOGRAFIA","title":"CARTOGRAFÍA Y TOPOGRAFÍA","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"03_HIDROLOGIA","title":"HIDROLOGÍA","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"04_GEOLOGIA_Y_GEOTECNIA","title":"GEOLOGÍA Y GEOTECNIA","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"05_OBRAS_DE_CABECERA","title":"OBRAS DE CABECERA","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"06_HIDRAULICA_DE_CONDUCCIONES","title":"HIDRÁULICA DE CONDUCCIONES","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"07_PRESA_EMBALSES","title":"PRESA, EMBALSES","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"08_OBRAS_SUBTERRANEAS","title":"OBRAS SUBTERRÁNEAS","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"09_OBRA_CIVIL_TUBERIA_FORZADA","title":"OBRA CIVIL TUBERÍA FORZADA","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"10_OBRA_CIVIL_CASA_DE_MAQUINAS","title":"OBRA CIVIL CASA DE MÁQUINAS"},
      {"name":"11_CAMINOS_DE_ACCESO","title":"CAMINOS DE ACCESO","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"12_LINEA_TRANSMISION","title":"LÍNEA TRANSMISIÓN","children":[{"name":"Memorias","title":"Memorias"},{"name":"Anexos","title":"Anexos"},{"name":"Planos","title":"Planos"}]},
      {"name":"13_COSTOS","title":"COSTOS"},
      {"name":"14_PLAN_ENERGETICO","title":"PLAN ENERGÉTICO"}
    ]'::jsonb
  )
ON CONFLICT (nombre) DO NOTHING;
