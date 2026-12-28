import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";
import { NONE_VALUE } from "./documento-form.constants";

interface ConfidencialidadSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

export function ConfidencialidadSelector({
  value,
  onChange,
  disabled,
}: ConfidencialidadSelectorProps) {
  const { opciones } = useNivelesDocumento();

  return (
    <AuthorityAutocomplete
      kind="option"
      id="doc-confidencialidad"
      className="h-8.5 text-xs"
      placeholder="Sin especificar"
      searchPlaceholder="Buscar nivel..."
      emptyMessage="No hay niveles de confidencialidad."
      options={opciones}
      value={value === NONE_VALUE ? "" : (value ?? "")}
      onChange={(nivel) => onChange(nivel || NONE_VALUE)}
      disabled={disabled}
    />
  );
}
