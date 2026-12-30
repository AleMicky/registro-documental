import { useMemo } from "react";
import {
  type DynamicCatalogOption,
  useEstadosDocumentalesQuery,
  useNivelesConfidencialidadQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";

/** Opciones para los campos de tipo "Catálogo del sistema". */
export function useCatalogOptions(
  enabled: boolean,
  siteId?: string,
): Record<string, DynamicCatalogOption[]> {
  const tipos = useTiposDocumentalesQuery(true, enabled, siteId).data;
  const niveles = useNivelesConfidencialidadQuery(true, enabled).data;
  const estados = useEstadosDocumentalesQuery(true, enabled).data;

  return useMemo(
    () => ({
      "tipos-documentales": (tipos ?? []).map((t) => ({
        value: t.codigo,
        label: `${t.codigo} — ${t.nombre}`,
        keywords: t.sinonimos ?? undefined,
      })),
      "niveles-confidencialidad": (niveles ?? []).map((n) => ({
        value: n.codigo,
        label: n.nombre,
      })),
      "estados-documentales": (estados ?? []).map((e) => ({
        value: e.codigo,
        label: e.nombre,
      })),
    }),
    [tipos, niveles, estados],
  );
}
