import { ArrowLeft, Upload } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { textoCelda } from "../../utils/carga-masiva.utils/textoCelda";

interface Props {
  /** Solo las filas que se van a registrar. */
  rows: BulkRowItem[];
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  destino?: string;
  blockedReason: string | null;
  onConfirm: () => void;
  onCorrect: () => void;
}

/** Resumen previo: hasta confirmar aquí no se sube ni se registra nada. */
export function CargaMasivaResumen({
  rows,
  columns,
  tipos,
  destino,
  blockedReason,
  onConfirm,
  onCorrect,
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

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <div className="border-b border-border/70 bg-muted/25 px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight">
          Revisa antes de registrar {rows.length} documento(s)
        </h2>
        <p className="text-xs break-words text-muted-foreground">
          Todavía no se guardó nada. Destino: {destino}
        </p>
        <p className="text-[11px] text-muted-foreground">
          En <span className="font-semibold text-primary">azul</span>, lo que
          modificaste en la grilla.
        </p>
      </div>

      {comunes.length > 0 && (
        <div className="space-y-2 border-b border-border/70 bg-primary/5 px-4 py-3">
          <h3 className="text-xs font-semibold">Igual en todos</h3>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {comunes.map(({ col, textos }) => (
              <div key={col.key} className="min-w-0">
                <dt className="text-[11px] text-muted-foreground">
                  {col.label}
                </dt>
                <dd
                  className={cn(
                    "text-xs font-medium break-words",
                    rows.some((row) => editado(row, col.key)) && "text-primary",
                  )}
                >
                  {textos[0]}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <ol className="max-h-[50vh] divide-y divide-border/60 overflow-y-auto">
        {rows.map((row, index) => (
          <li key={row.id} className="space-y-1.5 px-4 py-2.5">
            <p className="text-xs font-semibold break-words">
              {index + 1}. {row.titulo}
              <span className="ml-2 font-normal text-muted-foreground">
                {row.file.name}
              </span>
            </p>
            <dl className="flex flex-wrap gap-x-5 gap-y-1">
              {propios.map(({ col, textos }) =>
                textos[index] ? (
                  <div key={col.key} className="flex min-w-0 gap-1 text-xs">
                    <dt className="text-muted-foreground">{col.label}:</dt>
                    <dd
                      className={cn(
                        "min-w-0 font-medium break-words",
                        editado(row, col.key) && "text-primary",
                      )}
                    >
                      {textos[index]}
                    </dd>
                  </div>
                ) : null,
              )}
            </dl>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8"
          onClick={onCorrect}
        >
          <ArrowLeft className="size-3.5" />
          Volver a corregir
        </Button>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {blockedReason && (
            <span className="text-xs text-destructive">{blockedReason}</span>
          )}
          <Button
            type="button"
            size="sm"
            className="h-8"
            disabled={Boolean(blockedReason) || rows.length === 0}
            onClick={onConfirm}
          >
            <Upload className="size-3.5" />
            Confirmar y registrar
          </Button>
        </div>
      </div>
    </Card>
  );
}
