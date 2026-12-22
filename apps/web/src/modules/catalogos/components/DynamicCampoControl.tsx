import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { CatCampoDocumentoItem } from "../services/campos-documento.service";

const NONE_OPTION = "__none__";

export interface DynamicCatalogOption {
  value: string;
  label: string;
}

interface DynamicCampoControlProps {
  id?: string;
  campo: CatCampoDocumentoItem;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
  catalogOptionsBySource?: Record<string, DynamicCatalogOption[]>;
}

export function DynamicCampoControl({
  id,
  campo,
  value,
  onChange,
  disabled = false,
  compact = false,
  catalogOptionsBySource = {},
}: DynamicCampoControlProps) {
  const heightClass = compact ? "h-7.5 text-xs" : "h-8 text-xs";

  if (campo.tipoControl === "SELECT_CATALOGO") {
    const options = campo.catalogoFuente
      ? (catalogOptionsBySource[campo.catalogoFuente] ?? [])
      : [];
    return (
      <Select
        value={value || NONE_OPTION}
        onValueChange={(next) => onChange(next === NONE_OPTION ? "" : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className={heightClass}>
          <SelectValue placeholder={campo.placeholder || "Sin definir"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE_OPTION}>Sin definir</SelectItem>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (campo.tipoControl === "SELECCION") {
    const options = campo.opciones ?? [];
    return (
      <Select
        value={value || NONE_OPTION}
        onValueChange={(next) => onChange(next === NONE_OPTION ? "" : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className={heightClass}>
          <SelectValue placeholder={campo.placeholder || "Seleccionar..."} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE_OPTION}>Sin definir</SelectItem>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (campo.tipoControl === "SELECCION_MULTIPLE") {
    const options = campo.opciones ?? [];
    const selected = new Set(
      value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    );

    const toggleOption = (opt: string, checked: boolean) => {
      const next = new Set(selected);
      if (checked) next.add(opt);
      else next.delete(opt);
      onChange(Array.from(next).join(", "));
    };

    return (
      <div className="flex flex-wrap gap-1.5 rounded-md border border-input bg-background p-1.5">
        {options.length === 0 ? (
          <span className="text-[11px] text-muted-foreground">
            Sin opciones definidas
          </span>
        ) : (
          options.map((opt) => (
            <label
              key={opt}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-border/60 bg-muted/30 px-2 py-0.5 text-[11px] hover:bg-muted/60"
            >
              <Checkbox
                checked={selected.has(opt)}
                onCheckedChange={(v) => toggleOption(opt, v === true)}
                disabled={disabled}
              />
              <span>{opt}</span>
            </label>
          ))
        )}
      </div>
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
