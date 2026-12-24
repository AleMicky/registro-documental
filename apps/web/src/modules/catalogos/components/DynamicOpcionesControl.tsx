import { useEffect } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { useCampoOpcionesQuery } from "../hooks/useCampoOpciones";
import type { CatCampoDocumentoItem } from "../services/campos-documento.service";
import { cumpleCondiciones } from "./campo-opciones/filtrar-opciones";

interface DynamicOpcionesControlProps {
  id?: string;
  campo: CatCampoDocumentoItem;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  className: string;
  siteId?: string;
  /** Valores actuales del formulario por clave de campo, para las condiciones. */
  valores?: Record<string, string>;
}

export function DynamicOpcionesControl({
  id,
  campo,
  value,
  onChange,
  disabled,
  className,
  siteId,
  valores,
}: DynamicOpcionesControlProps) {
  const query = useCampoOpcionesQuery(siteId);
  const todas = (query.data?.opciones ?? []).filter(
    (o) => o.campoId === campo.id,
  );
  const visibles = valores
    ? todas.filter((o) => cumpleCondiciones(o, valores))
    : todas;
  const elegidos = value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  // Solo se descartan opciones conocidas; los valores antiguos se conservan.
  const validos = elegidos.filter(
    (codigo) =>
      visibles.some((o) => o.codigo === codigo) ||
      !todas.some((o) => o.codigo === codigo),
  );
  const depurado =
    validos.length === elegidos.length ? value : validos.join(", ");

  useEffect(() => {
    if (depurado !== value) onChange(depurado);
  }, [depurado, value, onChange]);

  const options = visibles.map((o) => ({
    value: o.codigo,
    label: `${o.codigo} — ${o.valor}`,
  }));

  if (campo.tipoControl === "SELECCION") {
    return (
      <AuthorityAutocomplete
        kind="option"
        id={id}
        className={className}
        options={options}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={campo.placeholder || "Sin definir"}
      />
    );
  }

  const toggle = (codigo: string, checked: boolean) => {
    const next = new Set(elegidos);
    if (checked) next.add(codigo);
    else next.delete(codigo);
    onChange(Array.from(next).join(", "));
  };

  return (
    <div className="flex flex-wrap gap-1.5 rounded-md border border-input bg-background p-1.5">
      {options.length === 0 ? (
        <span className="text-[11px] text-muted-foreground">
          Sin opciones disponibles
        </span>
      ) : (
        options.map((opt) => (
          <label
            key={opt.value}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-border/60 bg-muted/30 px-2 py-0.5 text-[11px] hover:bg-muted/60"
          >
            <Checkbox
              checked={elegidos.includes(opt.value)}
              onCheckedChange={(v) => toggle(opt.value, v === true)}
              disabled={disabled}
            />
            <span>{opt.label}</span>
          </label>
        ))
      )}
    </div>
  );
}
