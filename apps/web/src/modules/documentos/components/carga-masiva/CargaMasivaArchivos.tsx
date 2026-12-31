import { Folder, X } from "lucide-react";
import { Fragment } from "react";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { textoCelda } from "../../utils/carga-masiva.utils/textoCelda";
import { getFileTypeVisual } from "../../utils/file.utils";

interface Props {
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  disabled: boolean;
  onRemove: (rowId: string) => void;
}

/** Paso 2: archivos agregados y los datos que pide la carpeta. */
export function CargaMasivaArchivos({
  rows,
  columns,
  tipos,
  disabled,
  onRemove,
}: Props) {
  const { opciones: niveles } = useNivelesDocumento();
  if (rows.length === 0) return null;

  const grupos = new Map<string, BulkRowItem[]>();
  for (const row of rows) {
    const ruta = row.carpetas?.join(" / ") ?? "";
    grupos.set(ruta, [...(grupos.get(ruta) ?? []), row]);
  }

  return (
    <>
      <ul className="divide-y divide-border/60">
        {[...grupos].map(([ruta, filas]) => (
          <Fragment key={ruta}>
            {ruta && (
              <li className="flex items-center gap-1.5 bg-muted/30 px-4 py-1.5 text-[11px] font-medium">
                <Folder className="size-3.5 shrink-0 text-amber-500" />
                <span className="min-w-0 break-all">{ruta}</span>
                <span className="shrink-0 text-muted-foreground">
                  ({filas.length})
                </span>
              </li>
            )}
            {filas.map((row) => {
              const visual = getFileTypeVisual(row.file.name, row.file.type);
              const FileIcon = visual.icon;
              return (
                <li
                  key={row.id}
                  className="flex items-center gap-2.5 px-4 py-2"
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-md border",
                      visual.containerClass,
                    )}
                  >
                    <FileIcon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium break-all">
                      {row.file.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {visual.extLabel} · {formatBytes(row.file.size)} ·
                      Modificado el{" "}
                      {new Date(row.file.lastModified).toLocaleDateString("es")}
                    </p>
                    {columns.some((col) => row.deCarpeta?.[col.key]) && (
                      <p className="text-[11px] break-words text-primary">
                        Por carpeta:{" "}
                        {columns
                          .filter((col) => row.deCarpeta?.[col.key])
                          .map(
                            (col) =>
                              `${col.label}: ${textoCelda(col, row, tipos, niveles)}`,
                          )
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={disabled || row.status === "success"}
                    onClick={() => onRemove(row.id)}
                    aria-label={`Quitar ${row.file.name}`}
                    title="Quitar archivo"
                    className="shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              );
            })}
          </Fragment>
        ))}
      </ul>
      <p className="mt-auto border-t border-border/60 px-4 py-2.5 text-[11px] break-words text-muted-foreground">
        En la revisión completarás:{" "}
        {columns.map((col, i) => (
          <span key={col.key}>
            {i > 0 && ", "}
            <span className="text-foreground/80">{col.label}</span>
            {col.required && <span className="text-destructive">*</span>}
          </span>
        ))}
      </p>
    </>
  );
}
