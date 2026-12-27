import { cn } from "@/lib/utils";

interface CarpetaAccesoModoProps {
  isCustom: boolean;
  onInherit: () => void;
  onCustomize: () => void;
}

export function CarpetaAccesoModo({
  isCustom,
  onInherit,
  onCustomize,
}: CarpetaAccesoModoProps) {
  const options = [
    {
      title: "Igual que la carpeta superior",
      help: "Usa los mismos accesos que el nivel de arriba.",
      checked: !isCustom,
      onSelect: onInherit,
    },
    {
      title: "Personalizado",
      help: "Esta carpeta tiene sus propias reglas.",
      checked: isCustom,
      onSelect: onCustomize,
    },
  ];

  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="sr-only">Tipo de acceso de la carpeta</legend>
      {options.map((option) => (
        <label
          key={option.title}
          className={cn(
            "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3.5 py-2.5 transition-colors",
            option.checked
              ? "border-primary/40 bg-primary/[0.05]"
              : "border-border/80 hover:bg-muted/40",
          )}
        >
          <input
            type="radio"
            name="modo-acceso"
            className="mt-0.5 accent-primary"
            checked={option.checked}
            onChange={option.onSelect}
          />
          <span className="min-w-0">
            <span className="block text-xs font-medium text-foreground">
              {option.title}
            </span>
            <span className="block text-xs text-muted-foreground">
              {option.help}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
