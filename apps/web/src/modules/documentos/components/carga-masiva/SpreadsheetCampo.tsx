import { DynamicCampoControl } from "@/modules/catalogos";
import type { BulkColumnDef, BulkRowItem } from "../../types";
import { getCellDisplayValue } from "../../utils/carga-masiva.utils";

interface Props {
  row: BulkRowItem;
  col: BulkColumnDef;
  disabled: boolean;
  registerRef: (el: HTMLElement | null) => void;
  onFocus: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLElement>) => void;
  onChange: (value: string) => void;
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
}: Props) {
  if (!col.campo) return null;

  return (
    <div
      className="flex min-h-7 items-center [&_button]:h-6 [&_input:not([type=checkbox])]:h-6 px-1"
      ref={(el) =>
        registerRef(
          el?.querySelector<HTMLElement>("input, textarea, button") ?? el,
        )
      }
      onFocus={onFocus}
      onKeyDown={(e) => {
        const target = e.target as HTMLElement;
        // El buscador vive en un portal: sus teclas son solo suyas.
        if (!e.currentTarget.contains(target) || e.defaultPrevented) return;
        // En un desplegable, Enter y las flechas lo abren.
        const esBoton = target.tagName === "BUTTON";
        if (!esBoton || e.key === "Tab" || e.ctrlKey || e.metaKey) onKeyDown(e);
      }}
      onPaste={(e) => {
        if (e.currentTarget.contains(e.target as Node)) onPaste(e);
      }}
    >
      <div className="w-full min-w-0">
        <DynamicCampoControl
          campo={col.campo}
          value={getCellDisplayValue(row, col)}
          onChange={onChange}
          disabled={disabled}
          compact
          siteId={col.siteId}
          catalogOptionsBySource={col.opciones}
          valores={{
            ...col.relleno,
            ...row.delArchivo,
            ...row.deIa,
            ...col.carpeta,
            ...row.deCarpeta,
            ...row.metadatos,
          }}
        />
      </div>
    </div>
  );
}
