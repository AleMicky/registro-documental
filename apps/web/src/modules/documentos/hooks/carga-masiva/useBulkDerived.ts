import { useMemo } from "react";
import type { BulkFilterMode, BulkRowItem } from "../../types";
import { validateBulkRows } from "../../utils/carga-masiva.utils";
import type { ColumnaPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";

interface Params {
  rows: BulkRowItem[];
  columnas: ColumnaPlantilla[];
  filterMode: BulkFilterMode;
}

export function useBulkDerived({ rows, columnas, filterMode }: Params) {
  const errorsMap = useMemo(
    () => validateBulkRows(rows, columnas),
    [rows, columnas],
  );

  const counts = useMemo(() => {
    let pending = 0;
    let validationErrorRows = 0;
    let success = 0;
    let failed = 0;

    for (const row of rows) {
      if (row.status === "success") {
        success += 1;
      } else if (row.status === "error") {
        failed += 1;
      } else {
        pending += 1;
        if (errorsMap[row.id]) {
          validationErrorRows += 1;
        }
      }
    }

    return { pending, validationErrorRows, success, failed };
  }, [errorsMap, rows]);

  const visibleRows = useMemo(() => {
    if (filterMode === "all") return rows;
    if (filterMode === "pending") {
      return rows.filter(
        (r) => r.status === "pending" || r.status === "uploading",
      );
    }
    if (filterMode === "success") {
      return rows.filter((r) => r.status === "success");
    }
    return rows.filter((r) => r.status === "error" || Boolean(errorsMap[r.id]));
  }, [errorsMap, filterMode, rows]);

  return { errorsMap, counts, visibleRows };
}
