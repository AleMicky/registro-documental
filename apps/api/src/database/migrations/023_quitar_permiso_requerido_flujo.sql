-- Los permisos sobre documentos los controla Alfresco.
ALTER TABLE cat_flujo_transiciones DROP COLUMN IF EXISTS permiso_requerido;
