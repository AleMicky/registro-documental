import { Checkbox } from "@/components/ui/checkbox";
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
          <Checkbox
            checked={sinFecha}
            disabled={disabled}
            onCheckedChange={(v) => onToggleSinFecha(String(v === true))}
          />
          No identificada
        </label>
      )}
    </div>
  );
}
