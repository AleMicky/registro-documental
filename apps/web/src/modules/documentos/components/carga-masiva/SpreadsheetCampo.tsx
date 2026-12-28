import { DynamicCampoControl } from "@/modules/catalogos";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { getCellDisplayValue, SIN_FECHA } from "../../utils/carga-masiva.utils";

interface Props {
  row: BulkRowItem;
  col: BulkColumnDef;
  disabled: boolean;
  registerRef: (el: HTMLElement | null) => void;
  onFocus: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLElement>) => void;
  onChange: (value: string) => void;
  onToggleSinFecha: (value: string) => void;
}

/** Celda de un campo de metadatos, con el control que define el catálogo. */
export function SpreadsheetCampo({
  row,
  col,
  disabled,
  registerRef,
  onFocus,
  onKeyDown,
  onPaste,
  onChange,
  onToggleSinFecha,
}: Props) {
  if (!col.campo) return null;
  const esFecha = col.key === "fechaDocumento";
  const sinFecha = esFecha && row.metadatos[SIN_FECHA] === "true";

  return (
    <div
      className="flex min-h-7 items-center [&_button]:h-6 [&_input:not([type=checkbox])]:h-6 gap-2 px-1"
      ref={(el) =>
        registerRef(
          el?.querySelector<HTMLElement>("input, textarea, button") ?? el,
        )
      }
      onFocus={onFocus}
      onKeyDown={(e) => {
        // Las listas desplegables usan Enter y flechas para sí mismas.
        if (!e.defaultPrevented) onKeyDown(e);
      }}
      onPaste={onPaste}
    >
      <div className="w-full min-w-0">
        <DynamicCampoControl
          campo={col.campo}
          value={getCellDisplayValue(row, col)}
          onChange={onChange}
          disabled={disabled || sinFecha}
          compact
          siteId={col.siteId}
          catalogOptionsBySource={col.opciones}
          valores={{
            ...col.relleno,
            ...row.delArchivo,
            ...col.carpeta,
            ...row.metadatos,
          }}
        />
      </div>
      {esFecha && (
        <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[11px] text-muted-foreground">
          <input
            type="checkbox"
            checked={sinFecha}
            disabled={disabled}
            onChange={(e) => onToggleSinFecha(String(e.target.checked))}
            className="size-3.5 accent-primary"
          />
          No identificada
        </label>
      )}
    </div>
  );
}
