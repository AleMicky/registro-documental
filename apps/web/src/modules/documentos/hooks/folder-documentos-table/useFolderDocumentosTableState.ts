import { useMemo, useState } from "react";
import {
  type FichaFilterMode,
  type FolderDocumentosTableProps,
} from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";

export function useFolderDocumentosTableState({
  items,
}: FolderDocumentosTableProps) {
  const [fichaFilter, setFichaFilter] = useState<FichaFilterMode>("all");
  const { conFichaCount, sinFichaCount, filteredItems } = useMemo(() => {
    let conFicha = 0;
    let sinFicha = 0;
    for (const item of items) {
      if (item.hasFicha) conFicha += 1;
      else sinFicha += 1;
    }

    const filtered =
      fichaFilter === "all"
        ? items
        : fichaFilter === "cataloged"
          ? items.filter((i) => i.hasFicha)
          : items.filter((i) => !i.hasFicha);

    return {
      conFichaCount: conFicha,
      sinFichaCount: sinFicha,
      filteredItems: filtered,
    };
  }, [fichaFilter, items]);

  return {
    fichaFilter,
    setFichaFilter,
    conFichaCount,
    sinFichaCount,
    filteredItems,
  };
}
