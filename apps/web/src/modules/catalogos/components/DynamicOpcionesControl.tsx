import { useEffect } from "react";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { useCampoOpcionesQuery } from "../hooks/useCampoOpciones";
import type { CatCampoDocumentoItem } from "../services/campos-documento.service";
import { cumpleCondiciones } from "./campo-opciones/filtrar-opciones";
import { DynamicOpcionesMultiple } from "./DynamicOpcionesMultiple";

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

  return (
    <DynamicOpcionesMultiple
      id={id}
      className={className}
      options={options}
      elegidos={elegidos}
      onChange={onChange}
      disabled={disabled}
      placeholder={campo.placeholder ?? undefined}
    />
  );
}
