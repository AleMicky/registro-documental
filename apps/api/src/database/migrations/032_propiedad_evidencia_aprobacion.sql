-- Migración 032: la evidencia de aprobación es texto y tiene su propia
-- propiedad; antes apuntaba a la fecha de aprobación.
-- Idempotente.

UPDATE cat_campos_documento
SET alfresco_propiedad = 'ende:evidenciaAprobacion', updated_at = NOW()
WHERE clave = 'evidenciaAprobacion'
  AND alfresco_propiedad = 'ende:fechaAprobacion';
