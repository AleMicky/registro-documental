import type { CatTipoDocumental } from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import { cn } from "@/lib/utils";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
} from "../../constants";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import {
  extractMetaClave,
  getCellDisplayValue,
  isMetaColumnKey,
} from "../../utils/carga-masiva.utils";

interface SpreadsheetCellProps {
  row: BulkRowItem;
  rowIndex: number;
  col: BulkColumnDef;
  colIndex: number;
  applicable: boolean;
  locked: boolean;
  isActive: boolean;
  error?: string;
  tipos: CatTipoDocumental[];
  expedientes: Expediente[];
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
  applicable,
  locked,
  isActive,
  error,
  tipos,
  expedientes,
  registerInputRef,
  onActivate,
  onChange,
  onNavigate,
  onFillDown,
  onPasteGrid,
}: SpreadsheetCellProps) {
  const isDisabled = locked || !applicable;
  const displayValue = getCellDisplayValue(row, col);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
      e.preventDefault();
      if (!isDisabled) {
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
    if (isDisabled) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;

    const isMultiCell = text.includes("\t") || text.includes("\n");
    const isNonTextControl =
      col.kind === "select" ||
      col.metaCampo?.tipoDato === "SELECCION" ||
      col.metaCampo?.tipoDato === "BOOLEANO" ||
      col.metaCampo?.tipoDato === "FECHA";

    if (isMultiCell || isNonTextControl) {
      const handled = onPasteGrid(rowIndex, colIndex, text);
      if (handled) {
        e.preventDefault();
      }
    }
  };

  const baseInputClass =
    "h-8 w-full bg-transparent px-2 text-xs text-foreground outline-none placeholder:text-muted-foreground/55 disabled:cursor-not-allowed disabled:text-muted-foreground";

  const renderControl = () => {
    if (!applicable) {
      return (
        <div
          ref={(el) => registerInputRef(rowIndex, colIndex, el)}
          tabIndex={-1}
          className="flex h-8 w-full items-center justify-center bg-muted/40 px-2 text-[10px] text-muted-foreground/50 select-none"
          title="No aplica para el tipo documental de esta fila"
        >
          —
        </div>
      );
    }

    if (col.key === "tipoDocumental") {
      return (
        <select
          ref={(el) => registerInputRef(rowIndex, colIndex, el)}
          value={row.tipoDocumental}
          disabled={isDisabled}
          onFocus={() => onActivate(rowIndex, colIndex)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onChange={(e) => onChange(row.id, col, e.target.value)}
          className={cn(baseInputClass, "cursor-pointer pr-1")}
        >
          <option value="">Sin tipo</option>
          {tipos.map((tipo) => (
            <option key={tipo.id} value={tipo.codigo}>
              {tipo.codigo} — {tipo.nombre}
            </option>
          ))}
        </select>
      );
    }

    if (col.key === "confidencialidad") {
      return (
        <select
          ref={(el) => registerInputRef(rowIndex, colIndex, el)}
          value={row.confidencialidad}
          disabled={isDisabled}
          onFocus={() => onActivate(rowIndex, colIndex)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onChange={(e) => onChange(row.id, col, e.target.value)}
          className={cn(baseInputClass, "cursor-pointer pr-1")}
        >
          <option value="">Sin definir</option>
          {DOCUMENTO_CONFIDENCIALIDADES.map((c) => (
            <option key={c} value={c}>
              {DOCUMENTO_CONFIDENCIALIDAD_LABELS[c]}
            </option>
          ))}
        </select>
      );
    }

    if (col.key === "expedienteId") {
      return (
        <select
          ref={(el) => registerInputRef(rowIndex, colIndex, el)}
          value={row.expedienteId}
          disabled={isDisabled}
          onFocus={() => onActivate(rowIndex, colIndex)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onChange={(e) => onChange(row.id, col, e.target.value)}
          className={cn(baseInputClass, "cursor-pointer pr-1")}
        >
          <option value="">Sin expediente</option>
          {expedientes.map((exp) => (
            <option key={exp.id} value={exp.id}>
              {exp.codigo} — {exp.titulo}
            </option>
          ))}
        </select>
      );
    }

    if (col.kind === "meta" && col.metaCampo && isMetaColumnKey(col.key)) {
      const clave = extractMetaClave(col.key);
      const rawVal = row.metadatos[clave];

      if (col.metaCampo.tipoDato === "BOOLEANO") {
        const checked = rawVal === true || rawVal === "true";
        return (
          <div
            className="flex h-8 w-full items-center justify-center"
            onClick={() => onActivate(rowIndex, colIndex)}
          >
            <input
              ref={(el) => registerInputRef(rowIndex, colIndex, el)}
              type="checkbox"
              checked={checked}
              disabled={isDisabled}
              onFocus={() => onActivate(rowIndex, colIndex)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              onChange={(e) => onChange(row.id, col, e.target.checked)}
              aria-label={col.label}
              className="size-3.5 cursor-pointer rounded border-input accent-primary disabled:cursor-not-allowed"
            />
          </div>
        );
      }

      if (col.metaCampo.tipoDato === "SELECCION") {
        return (
          <select
            ref={(el) => registerInputRef(rowIndex, colIndex, el)}
            value={displayValue}
            disabled={isDisabled}
            onFocus={() => onActivate(rowIndex, colIndex)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onChange={(e) => onChange(row.id, col, e.target.value)}
            className={cn(baseInputClass, "cursor-pointer pr-1")}
          >
            <option value="">Seleccionar...</option>
            {col.metaCampo.opciones.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );
      }

      if (col.metaCampo.tipoDato === "FECHA") {
        return (
          <input
            ref={(el) => registerInputRef(rowIndex, colIndex, el)}
            type="date"
            value={displayValue}
            disabled={isDisabled}
            onFocus={() => onActivate(rowIndex, colIndex)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onChange={(e) => onChange(row.id, col, e.target.value)}
            className={cn(baseInputClass, "font-mono text-[11px]")}
          />
        );
      }

      if (
        col.metaCampo.tipoDato === "NUMERO" ||
        col.metaCampo.tipoDato === "MONEDA"
      ) {
        return (
          <input
            ref={(el) => registerInputRef(rowIndex, colIndex, el)}
            type="text"
            inputMode="decimal"
            value={displayValue}
            disabled={isDisabled}
            placeholder={col.metaCampo.tipoDato === "MONEDA" ? "0.00" : "0"}
            onFocus={() => onActivate(rowIndex, colIndex)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onChange={(e) => onChange(row.id, col, e.target.value)}
            className={cn(
              baseInputClass,
              "text-right font-mono text-[11px] tabular-nums",
            )}
          />
        );
      }

      return (
        <input
          ref={(el) => registerInputRef(rowIndex, colIndex, el)}
          type="text"
          value={displayValue}
          disabled={isDisabled}
          placeholder={col.metaCampo.obligatorio ? "Requerido..." : ""}
          onFocus={() => onActivate(rowIndex, colIndex)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onChange={(e) => onChange(row.id, col, e.target.value)}
          className={baseInputClass}
        />
      );
    }

    // Campos de texto estándar (titulo, codigo, descripcion)
    return (
      <input
        ref={(el) => registerInputRef(rowIndex, colIndex, el)}
        type="text"
        value={displayValue}
        disabled={isDisabled}
        placeholder={
          col.key === "codigo"
            ? "Auto correlativo"
            : col.key === "titulo"
              ? "Título del documento..."
              : col.key === "descripcion"
                ? "Opcional..."
                : ""
        }
        onFocus={() => onActivate(rowIndex, colIndex)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onChange={(e) => onChange(row.id, col, e.target.value)}
        className={cn(
          baseInputClass,
          col.key === "codigo" && "font-mono text-[11px]",
          col.key === "titulo" && "font-medium",
        )}
      />
    );
  };

  return (
    <td
      title={error}
      className={cn(
        "relative border-r border-b border-border/70 p-0 align-middle transition-colors",
        col.widthClass,
        error && "bg-destructive/10 ring-1 ring-destructive/75 ring-inset",
        !error && isActive && "bg-primary/[0.04] ring-2 ring-primary ring-inset",
        row.status === "success" && "bg-emerald-500/[0.04]",
      )}
    >
      {renderControl()}

      {/* Tirador estilo Excel (Fill Down) en la esquina inferior derecha de la celda activa */}
      {isActive && !isDisabled && (
        <button
          type="button"
          tabIndex={-1}
          title="Rellenar hacia abajo (Ctrl+D)"
          aria-label="Rellenar esta columna hacia abajo"
          onMouseDown={(e) => {
            e.preventDefault();
            onFillDown(rowIndex, colIndex);
          }}
          className="absolute right-0 bottom-0 z-10 size-2.5 cursor-crosshair border border-background bg-primary transition-transform hover:scale-125"
        />
      )}
    </td>
  );
}
