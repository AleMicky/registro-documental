import { useMisPermisosQuery } from "@/modules/seguridad/hooks/usePermisosGranulares";

export function useDocumentosTableState() {
  const permisosQuery = useMisPermisosQuery();
  const puedeDescargar = permisosQuery.data?.puedeDescargar ?? true;

  return { puedeDescargar };
}
