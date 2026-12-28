import { createContext, useContext } from "react";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { useCargaMasivaSpreadsheetModel } from "../../hooks/carga-masiva-spreadsheet/useCargaMasivaSpreadsheetModel";
import type { BulkRowErrorsMap } from "../../types";
import type { CargaMasivaSpreadsheetProps } from "./CargaMasivaSpreadsheetProps";

/**
 * Lo que cambia mientras se edita llega a las celdas por contexto: así las
 * columnas de TanStack no se recrean y el cursor no pierde el foco.
 */
export interface GridContextValue extends Pick<
  CargaMasivaSpreadsheetProps,
  "isUploading" | "onCellChange" | "onPasteGrid" | "onRemoveRow"
> {
  errorsMap: BulkRowErrorsMap;
  tipos: CatTipoDocumental[];
  model: ReturnType<typeof useCargaMasivaSpreadsheetModel>;
}

export const GridContext = createContext<GridContextValue | null>(null);

export function useGrid(): GridContextValue {
  const value = useContext(GridContext);
  if (!value) throw new Error("La celda debe estar dentro de la grilla.");
  return value;
}
