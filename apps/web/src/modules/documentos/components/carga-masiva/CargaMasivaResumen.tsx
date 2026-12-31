import { useEffect } from "react";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";
import { contar } from "../../utils/carga-masiva.utils/contar";
import { getFileTypeVisual } from "../../utils/file.utils";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { textoCelda } from "../../utils/carga-masiva.utils/textoCelda";
import { DatoResumen } from "./DatoResumen";

const DATOS = "grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4";

interface Props {
  /** Solo las filas que se van a registrar. */
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  /** Filas con datos por corregir, que no entran en esta tanda. */
  incompletas: number;
}

/** Resumen previo: hasta confirmar aquí no se sube ni se registra nada. */
export function CargaMasivaResumen({
  rows,
  columns,
  tipos,
  incompletas,
}: Props) {
  const { opciones: niveles } = useNivelesDocumento();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const datos = columns
    .filter((col) => col.key !== "titulo")
    .map((col) => ({
      col,
      textos: rows.map((row) => textoCelda(col, row, tipos, niveles)),
    }))
    .filter(({ textos }) => textos.some(Boolean));
  // Lo repetido se dice una vez; así cada documento muestra solo lo suyo.
  const comunes = datos.filter(
    ({ textos }) => rows.length > 1 && new Set(textos).size === 1,
  );
  const propios = datos.filter((dato) => !comunes.includes(dato));
  const editado = (row: BulkRowItem, key: string) => key in row.metadatos;

  const hayEditados = rows.some((row) =>
    datos.some(({ col }) => editado(row, col.key)),
  );

  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b border-border/70 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">
            Revisa antes de registrar {contar(rows.length, "documento")}
          </h2>
          <p className="text-xs text-muted-foreground">
            Todavía no se guardó nada: se registrará al confirmar.
            {incompletas > 0 &&
              ` Quedan ${incompletas} por corregir, que seguirán en el lote.`}
          </p>
        </div>
        {hayEditados && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            Completado por ti
          </p>
        )}
      </div>

      {comunes.length > 0 && (
        <section className="space-y-3 border-b border-border/70 bg-muted/30 px-4 py-3.5">
          <h3 className="text-xs font-semibold">Igual en todos</h3>
          <dl className={DATOS}>
            {comunes.map(({ col, textos }) => (
              <DatoResumen
                key={col.key}
                label={col.label}
                valor={textos[0]}
                editado={rows.some((row) => editado(row, col.key))}
              />
            ))}
          </dl>
        </section>
      )}

      <ol className="divide-y divide-border/60">
        {rows.map((row, index) => {
          const visual = getFileTypeVisual(row.file.name, row.file.type);
          const FileIcon = visual.icon;
          const suyos = propios.filter(({ textos }) => textos[index]);
          return (
            <li key={row.id} className="flex items-start gap-3 px-4 py-4">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                  visual.containerClass,
                )}
              >
                <FileIcon className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <p className="text-sm font-semibold break-words">
                    {row.titulo}
                  </p>
                  <p className="text-xs break-all text-muted-foreground">
                    {row.file.name} · {formatBytes(row.file.size)}
                  </p>
                </div>
                {suyos.length > 0 && (
                  <dl className={DATOS}>
                    {suyos.map(({ col, textos }) => (
                      <DatoResumen
                        key={col.key}
                        label={col.label}
                        valor={textos[index]}
                        editado={editado(row, col.key)}
                      />
                    ))}
                  </dl>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
