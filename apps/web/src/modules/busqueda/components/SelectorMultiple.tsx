import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { Popover } from "radix-ui";
import { cn } from "@/lib/utils";
import type { AuthorityAutocompleteOption } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { useAuthorityAutocompleteModel } from "@/modules/repositorio/hooks/authority-autocomplete/useAuthorityAutocompleteModel";

interface SelectorMultipleProps {
  id: string;
  options: AuthorityAutocompleteOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  emptyMessage: string;
}

/** Lista con buscador para marcar varias opciones; queda abierta al elegir. */
export function SelectorMultiple({
  id,
  options,
  value,
  onChange,
  placeholder,
  emptyMessage,
}: SelectorMultipleProps) {
  const lista = useAuthorityAutocompleteModel({
    kind: "option",
    options,
    value: value[0] ?? "",
    onChange: (opcion) =>
      onChange(
        value.includes(opcion)
          ? value.filter((v) => v !== opcion)
          : [...value, opcion],
      ),
    placeholder,
    emptyMessage,
    keepOpen: true,
  });
  const elegidas = value
    .map((v) => options.find((o) => o.value === v)?.label ?? v)
    .join(", ");

  return (
    <Popover.Root modal open={lista.open} onOpenChange={lista.handleOpenChange}>
      <div className="relative min-w-0">
        <Popover.Trigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={lista.open}
            title={elegidas || undefined}
            className="flex h-9 w-full min-w-0 items-center gap-1.5 rounded-md border border-input bg-background py-2 pr-14 pl-3 text-left text-xs shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span
              className={cn(
                "truncate",
                elegidas
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {elegidas || placeholder}
            </span>
            {value.length > 1 && (
              <span className="shrink-0 rounded bg-muted px-1 text-[11px] text-muted-foreground tabular-nums">
                {value.length}
              </span>
            )}
            <ChevronsUpDown className="absolute right-3 size-3.5 opacity-50" />
          </button>
        </Popover.Trigger>
        {value.length > 0 && (
          <button
            type="button"
            aria-label="Limpiar selección"
            onClick={() => onChange([])}
            className="absolute top-1/2 right-8 flex size-4 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        )}
      </div>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-[260px] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md"
        >
          <div className="flex items-center gap-2 border-b border-border/70 px-2.5 py-2">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={lista.inputRef}
              type="text"
              aria-label="Buscar opción"
              value={lista.query}
              onChange={(e) => {
                lista.setQuery(e.target.value);
                lista.setHighlightedIndex(0);
              }}
              onKeyDown={lista.handleKeyDown}
              placeholder={lista.resolvedSearchPlaceholder}
              className="h-6 w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div
            ref={lista.listRef}
            role="listbox"
            aria-multiselectable
            className="max-h-60 overflow-y-auto p-1"
          >
            {lista.filteredOptions.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                {lista.query.trim()
                  ? `Sin resultados para "${lista.query.trim()}".`
                  : emptyMessage}
              </p>
            )}
            {lista.filteredOptions.map((opcion, i) => {
              const elegida = value.includes(opcion.value);
              return (
                <button
                  key={opcion.value}
                  type="button"
                  role="option"
                  aria-selected={elegida}
                  data-option-index={i}
                  onMouseEnter={() => lista.setHighlightedIndex(i)}
                  onClick={() => lista.handleSelect(opcion.value)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs outline-none",
                    i === lista.effectiveHighlightedIndex &&
                      "bg-accent text-accent-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                      elegida
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input",
                    )}
                  >
                    {elegida && <Check className="size-3" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{opcion.label}</span>
                    {opcion.subtitle && (
                      <span className="ml-1.5 text-[11px] text-muted-foreground">
                        {opcion.subtitle}
                      </span>
                    )}
                  </span>
                  {opcion.badge && (
                    <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-[11px] text-muted-foreground tabular-nums">
                      {opcion.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="border-t border-border/70 bg-muted/25 px-2.5 py-1.5 text-[11px] text-muted-foreground">
            Puedes marcar varias
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
