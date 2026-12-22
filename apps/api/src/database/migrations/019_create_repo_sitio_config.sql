-- Migración 019: Configuración específica por sitio Alfresco
-- Permite sobrescribir por sitio: esquema de codificación, correlativos,
-- parámetros clave-valor y notificaciones por correo, heredando del global
-- cuando un valor no se define.
-- Estándar AuditableEntity: id, creado_por, actualizado_por, created_at, updated_at.

CREATE TABLE IF NOT EXISTS repo_sitio_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id VARCHAR(120) NOT NULL UNIQUE,
  document_library_node_id VARCHAR(120) NULL,
  esquema_codificacion_id UUID NULL
    REFERENCES cat_esquemas_codificacion (id) ON DELETE SET NULL,
  correlativo_por_sitio BOOLEAN NOT NULL DEFAULT FALSE,
  prefijo_sitio VARCHAR(40) NULL,
  prefijo_revision_override VARCHAR(20) NULL,
  digitos_correlativo_override INT NULL,
  parametros_override JSONB NOT NULL DEFAULT '{}'::jsonb,
  notificaciones_activas BOOLEAN NOT NULL DEFAULT FALSE,
  correo_remitente VARCHAR(180) NULL,
  correos_notificacion JSONB NOT NULL DEFAULT '[]'::jsonb,
  alertas_retencion_activas BOOLEAN NOT NULL DEFAULT TRUE,
  dias_aviso_retencion INT NOT NULL DEFAULT 30,
  notificar_subida BOOLEAN NOT NULL DEFAULT FALSE,
  notificar_revision BOOLEAN NOT NULL DEFAULT TRUE,
  notificar_aprobacion BOOLEAN NOT NULL DEFAULT TRUE,
  creado_por VARCHAR(120) NOT NULL DEFAULT 'system',
  actualizado_por VARCHAR(120) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_repo_sitio_config_site_id
  ON repo_sitio_config (site_id);

CREATE INDEX IF NOT EXISTS idx_repo_sitio_config_esquema
  ON repo_sitio_config (esquema_codificacion_id);
