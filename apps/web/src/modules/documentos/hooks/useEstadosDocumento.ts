import { useMemo } from "react";
import type { BadgeVariant } from "@/components/common/StatusBadge";
import { useEstadosDocumentalesQuery } from "@/modules/catalogos";

/** Estados del catálogo; incluye los inactivos para poder etiquetarlos. */
export function useEstadosDocumento() {
  const estados = useEstadosDocumentalesQuery(false).data;

  return useMemo(() => {
    const lista = estados ?? [];
    const porCodigo = new Map(lista.map((e) => [e.codigo, e]));
    return {
      opciones: lista
        .filter((e) => e.activo)
        .map((e) => ({ value: e.codigo, label: e.nombre })),
      retirados: lista.filter((e) => e.esRetirado).map((e) => e.codigo),
      inicial: lista.find((e) => e.activo && e.esInicial)?.codigo,
      etiqueta: (codigo: string) => porCodigo.get(codigo)?.nombre ?? codigo,
      variante: (codigo: string): BadgeVariant =>
        (porCodigo.get(codigo)?.colorVariant as BadgeVariant) ?? "secondary",
    };
  }, [estados]);
}
