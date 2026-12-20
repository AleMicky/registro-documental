-- Crea tabla de bitácora / auditoría institucional
CREATE TABLE IF NOT EXISTS auditoria_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario VARCHAR(120) NOT NULL,
  accion VARCHAR(80) NOT NULL,
  recurso_tipo VARCHAR(60) NOT NULL,
  recurso_id VARCHAR(128) NULL,
  recurso_nombre VARCHAR(255) NULL,
  detalle JSONB NULL,
  ip VARCHAR(64) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auditoria_logs_created_at ON auditoria_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_logs_usuario ON auditoria_logs (usuario);
CREATE INDEX IF NOT EXISTS idx_auditoria_logs_accion ON auditoria_logs (accion);
CREATE INDEX IF NOT EXISTS idx_auditoria_logs_recurso_tipo ON auditoria_logs (recurso_tipo);
