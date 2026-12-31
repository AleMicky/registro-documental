import { useMemo, useState } from "react";
import type { FichaFilterMode } from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";
import type { FolderDocumentItem } from "@/modules/documentos/types";

/** Separa los archivos catalogados de los que aún no tienen ficha. */
export function useFichaFilter(items: FolderDocumentItem[]) {
  const [selected, setFichaFilter] = useState<FichaFilterMode>("all");

  return useMemo(() => {
    const conFicha = items.filter((item) => item.hasFicha);
    const sinFicha = items.filter((item) => !item.hasFicha);
    // Solo tiene sentido filtrar si hay de ambos; si no, se quedaría vacío.
    const canFilter = conFicha.length > 0 && sinFicha.length > 0;
    const fichaFilter = canFilter ? selected : "all";

    return {
      canFilter,
      fichaFilter,
      setFichaFilter,
      conFichaCount: conFicha.length,
      sinFichaCount: sinFicha.length,
      filteredItems:
        fichaFilter === "cataloged"
          ? conFicha
          : fichaFilter === "uncataloged"
            ? sinFicha
            : items,
    };
  }, [items, selected]);
}
