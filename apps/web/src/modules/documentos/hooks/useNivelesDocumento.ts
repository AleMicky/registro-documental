import { useMemo } from "react";
import type { BadgeVariant } from "@/components/common/StatusBadge";
import { useNivelesConfidencialidadQuery } from "@/modules/catalogos";

/** Niveles del catálogo; incluye los inactivos para poder etiquetarlos. */
export function useNivelesDocumento() {
  const niveles = useNivelesConfidencialidadQuery(false).data;

  return useMemo(() => {
    const lista = niveles ?? [];
    const porCodigo = new Map(lista.map((n) => [n.codigo, n]));
    return {
      opciones: lista
        .filter((n) => n.activo)
        .map((n) => ({ value: n.codigo, label: n.nombre })),
      etiqueta: (codigo: string) => porCodigo.get(codigo)?.nombre ?? codigo,
      variante: (codigo: string): BadgeVariant =>
        (porCodigo.get(codigo)?.colorVariant as BadgeVariant) ?? "secondary",
    };
  }, [niveles]);
}
