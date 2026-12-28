import { useNivelesDocumento } from "@/modules/documentos/hooks/useNivelesDocumento";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { cn } from "@/lib/utils";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { getCellDisplayValue, SIN_FECHA } from "../../utils/carga-masiva.utils";
import { SpreadsheetCampo } from "./SpreadsheetCampo";

interface SpreadsheetCellProps {
  row: BulkRowItem;
  rowIndex: number;
  col: BulkColumnDef;
  colIndex: number;
  locked: boolean;
  isActive: boolean;
  error?: string;
  tipos: CatTipoDocumental[];
  registerInputRef: (
    rowIndex: number,
    colIndex: number,
    el: HTMLElement | null,
  ) => void;
  onActivate: (rowIndex: number, colIndex: number) => void;
  onChange: (rowId: string, col: BulkColumnDef, value: unknown) => void;
  onNavigate: (
    rowIndex: number,
    colIndex: number,
    dRow: number,
    dCol: number,
  ) => void;
  onFillDown: (rowIndex: number, colIndex: number) => void;
  onPasteGrid: (
    rowIndex: number,
    colIndex: number,
    rawClipboardText: string,
  ) => boolean;
}

export function SpreadsheetCell({
  row,
  rowIndex,
  col,
  colIndex,
  locked,
  isActive,
  error,
  tipos,
  registerInputRef,
  onActivate,
  onChange,
  onNavigate,
  onFillDown,
  onPasteGrid,
}: SpreadsheetCellProps) {
  const { opciones: niveles } = useNivelesDocumento();
  const displayValue = getCellDisplayValue(row, col);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
      e.preventDefault();
      if (!locked) {
        onFillDown(rowIndex, colIndex);
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      onNavigate(rowIndex, colIndex, e.shiftKey ? -1 : 1, 0);
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      onNavigate(rowIndex, colIndex, 0, e.shiftKey ? -1 : 1);
      return;
    }

    const tagName = (e.target as HTMLElement).tagName;
    if (e.key === "ArrowDown" && tagName !== "SELECT") {
      e.preventDefault();
      onNavigate(rowIndex, colIndex, 1, 0);
    } else if (e.key === "ArrowUp" && tagName !== "SELECT") {
      e.preventDefault();
      onNavigate(rowIndex, colIndex, -1, 0);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLElement>) => {
    if (locked) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;

    const isMultiCell = text.includes("\t") || text.includes("\n");
    const isNonTextControl = col.kind === "select";

    if (isMultiCell || isNonTextControl) {
      const handled = onPasteGrid(rowIndex, colIndex, text);
      if (handled) {
        e.preventDefault();
      }
    }
  };

  const baseInputClass =
    "h-7 w-full bg-transparent px-2 text-xs text-foreground outline-none placeholder:text-muted-foreground/55 disabled:cursor-not-allowed disabled:text-muted-foreground";

  const renderControl = () => {
    if (col.campo) {
      return (
        <SpreadsheetCampo
          row={row}
          col={col}
          disabled={locked}
          registerRef={(el) => registerInputRef(rowIndex, colIndex, el)}
          onFocus={() => onActivate(rowIndex, colIndex)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onChange={(value) => onChange(row.id, col, value)}
          onToggleSinFecha={(value) =>
            onChange(row.id, { ...col, key: SIN_FECHA }, value)
          }
        />
      );
    }

    if (col.kind === "select") {
      const opciones =
        col.key === "tipoDocumental"
          ? tipos.map((t) => ({
              value: t.codigo,
              label: `${t.codigo} — ${t.nombre}`,
            }))
          : niveles;
      return (
        <div
          ref={(el) =>
            registerInputRef(
              rowIndex,
              colIndex,
              el?.querySelector("button") ?? el,
            )
          }
          onFocus={() => onActivate(rowIndex, colIndex)}
          onKeyDown={(e) => {
            // El buscador vive en un portal: sus teclas son solo suyas.
            if (!e.currentTarget.contains(e.target as Node)) return;
            // Enter y las flechas abren la lista.
            if (e.key === "Tab" || e.ctrlKey || e.metaKey) handleKeyDown(e);
          }}
          onPaste={(e) => {
            if (e.currentTarget.contains(e.target as Node)) handlePaste(e);
          }}
        >
          <AuthorityAutocomplete
            kind="option"
            className="h-7 rounded-none border-0 bg-transparent px-2 text-xs shadow-none"
            placeholder={
              col.key === "tipoDocumental" ? "Sin tipo" : "Sin definir"
            }
            searchPlaceholder="Escribe para buscar..."
            emptyMessage="No hay opciones."
            options={opciones}
            value={displayValue}
            onChange={(v) => onChange(row.id, col, v)}
            disabled={locked}
          />
        </div>
      );
    }

    // Campos de texto estándar (título, descripción)
    return (
      <input
        ref={(el) => registerInputRef(rowIndex, colIndex, el)}
        type="text"
        value={displayValue}
        disabled={locked}
        placeholder={
          col.key === "titulo"
            ? "Título del documento..."
            : col.key === "descripcion"
              ? "Opcional..."
              : ""
        }
        onFocus={() => onActivate(rowIndex, colIndex)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onChange={(e) => onChange(row.id, col, e.target.value)}
        className={cn(baseInputClass, col.key === "titulo" && "font-medium")}
      />
    );
  };

  return (
    <div
      data-cell={`${row.id}:${col.key}`}
      title={error}
      className={cn(
        "relative",
        error && "bg-destructive/10 ring-1 ring-destructive/75 ring-inset",
        !error &&
          isActive &&
          "bg-primary/[0.04] ring-2 ring-primary ring-inset",
        row.status === "success" && "bg-emerald-500/[0.04]",
      )}
    >
      {renderControl()}
    </div>
  );
}
