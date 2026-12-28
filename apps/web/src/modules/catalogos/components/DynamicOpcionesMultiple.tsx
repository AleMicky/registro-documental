import { X } from "lucide-react";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";

interface Props {
  id?: string;
  options: { value: string; label: string }[];
  elegidos: string[];
  onChange: (value: string) => void;
  disabled: boolean;
  className: string;
  placeholder?: string;
}

/** Autocompletado que va sumando opciones; cada una se quita con su botón. */
export function DynamicOpcionesMultiple({
  id,
  options,
  elegidos,
  onChange,
  disabled,
  className,
  placeholder,
}: Props) {
  const cambiar = (codigos: string[]) => onChange(codigos.join(", "));

  return (
    <div className="min-w-0 space-y-1.5">
      <AuthorityAutocomplete
        kind="option"
        id={id}
        className={className}
        options={options.filter((o) => !elegidos.includes(o.value))}
        value=""
        onChange={(codigo) => codigo && cambiar([...elegidos, codigo])}
        disabled={disabled}
        placeholder={placeholder || "Buscar y agregar..."}
        emptyMessage="No quedan opciones por agregar."
      />
      {elegidos.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {elegidos.map((codigo) => {
            const texto =
              options.find((o) => o.value === codigo)?.label ?? codigo;
            return (
              <li
                key={codigo}
                className="inline-flex min-w-0 items-center gap-1 rounded border border-border/60 bg-muted/40 px-2 py-0.5 text-[11px]"
              >
                <span className="break-words">{texto}</span>
                <button
                  type="button"
                  aria-label={`Quitar ${texto}`}
                  disabled={disabled}
                  className="rounded-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
                  onClick={() => cambiar(elegidos.filter((c) => c !== codigo))}
                >
                  <X className="size-3" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
