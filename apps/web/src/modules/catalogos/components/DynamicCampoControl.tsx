import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { DynamicOpcionesControl } from "./DynamicOpcionesControl";
import type { CatCampoDocumentoItem } from "../services/campos-documento.service";

export interface DynamicCatalogOption {
  value: string;
  label: string;
  /** Sinónimos, separados por comas. */
  keywords?: string;
}

interface DynamicCampoControlProps {
  id?: string;
  campo: CatCampoDocumentoItem;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
  catalogOptionsBySource?: Record<string, DynamicCatalogOption[]>;
  siteId?: string;
  valores?: Record<string, string>;
}

export function DynamicCampoControl({
  id,
  campo,
  value,
  onChange,
  disabled = false,
  compact = false,
  catalogOptionsBySource = {},
  siteId,
  valores,
}: DynamicCampoControlProps) {
  const heightClass = compact ? "h-7.5 text-xs" : "h-8 text-xs";

  if (campo.tipoControl === "SELECT_CATALOGO") {
    return (
      <AuthorityAutocomplete
        kind="option"
        id={id}
        className={heightClass}
        options={
          campo.catalogoFuente
            ? (catalogOptionsBySource[campo.catalogoFuente] ?? [])
            : []
        }
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={campo.placeholder || "Sin definir"}
      />
    );
  }

  if (
    campo.tipoControl === "SELECCION" ||
    campo.tipoControl === "SELECCION_MULTIPLE"
  ) {
    return (
      <DynamicOpcionesControl
        id={id}
        campo={campo}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={heightClass}
        siteId={siteId}
        valores={valores}
      />
    );
  }

  if (campo.tipoControl === "BOOLEANO") {
    const checked = value.trim().toLowerCase() === "true";
    return (
      <div className="flex h-8 items-center gap-2">
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={(v) => onChange(v ? "true" : "false")}
          disabled={disabled}
        />
        <span className="text-xs text-muted-foreground">
          {checked ? "Sí" : "No"}
        </span>
      </div>
    );
  }

  if (campo.tipoControl === "TEXTAREA") {
    return (
      <textarea
        id={id}
        rows={compact ? 1 : 2}
        className="flex w-full rounded-md border border-input bg-transparent px-2.5 py-1.5 text-xs shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        placeholder={campo.placeholder ?? undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    );
  }

  const inputType =
    campo.tipoControl === "FECHA"
      ? "date"
      : campo.tipoControl === "NUMERO"
        ? "number"
        : "text";

  return (
    <Input
      id={id}
      type={inputType}
      className={heightClass}
      placeholder={
        campo.placeholder ??
        (campo.tipoControl === "LISTA"
          ? "Valores separados por coma"
          : undefined)
      }
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    />
  );
}
