import { formatBytes } from "@/lib/format";
import type { CatTipoDocumental } from "@/modules/catalogos";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { contar } from "../../utils/carga-masiva.utils/contar";
import { CargaMasivaArchivos } from "./CargaMasivaArchivos";
import { CargaMasivaDeshacer } from "./CargaMasivaDeshacer";
import { CargaMasivaDropzone } from "./CargaMasivaDropzone";

interface Props {
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  onAdd: (files: File[]) => void;
  onRemove: (rowId: string) => void;
}

/** Paso 2: zona para soltar archivos y, debajo, los ya agregados. */
export function CargaMasivaPasoArchivos({
  rows,
  columns,
  tipos,
  onAdd,
  onRemove,
}: Props) {
  const total = rows.reduce((suma, row) => suma + row.file.size, 0);

  return (
    <>
      <CargaMasivaDropzone
        titulo={`${contar(rows.length, "archivo")} · ${formatBytes(total)}`}
        onFilesAdded={onAdd}
      >
        {rows.length > 0 && (
          <CargaMasivaArchivos
            rows={rows}
            columns={columns}
            tipos={tipos}
            disabled={false}
            onRemove={onRemove}
          />
        )}
      </CargaMasivaDropzone>
      <CargaMasivaDeshacer className="border-t border-border/60 px-4 py-2" />
    </>
  );
}
