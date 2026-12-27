import { useNivelesDocumento } from "@/modules/documentos/hooks/useNivelesDocumento";
import { useMemo } from "react";
import type { BulkFilterMode, BulkRowItem } from "../../types";
import {
  buildBulkColumns,
  validateBulkRows,
} from "../../utils/carga-masiva.utils";

interface Params {
  rows: BulkRowItem[];
  camposVisibles: string[];
  filterMode: BulkFilterMode;
}

export function useBulkDerived({ rows, camposVisibles, filterMode }: Params) {
  const columns = useMemo(
    () => buildBulkColumns(camposVisibles),
    [camposVisibles],
  );

  const { opciones: niveles } = useNivelesDocumento();
  const errorsMap = useMemo(() => validateBulkRows({ rows, niveles }), [rows, niveles]);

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

  return { columns, errorsMap, counts, visibleRows };
}
