import { Check, ChevronsUpDown, Search, User, Users, X } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { type AuthorityAutocompleteProps } from "@/modules/repositorio/components/authority-autocomplete/AuthorityAutocomplete.shared";
import { useAuthorityAutocompleteModel } from "@/modules/repositorio/hooks/authority-autocomplete/useAuthorityAutocompleteModel";

export { type AuthorityAutocompleteOption } from "@/modules/repositorio/components/authority-autocomplete/AuthorityAutocomplete.shared";

const KIND_UNITS = {
  group: "grupo(s)",
  user: "usuario(s)",
  option: "opción(es)",
};

export function AuthorityAutocomplete({
  kind,
  id,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  disabled = false,
  clearable = true,
  className,
}: AuthorityAutocompleteProps) {
  const m0 = useAuthorityAutocompleteModel({
    kind,
    options,
    value,
    onChange,
    placeholder,
    searchPlaceholder,
    emptyMessage,
    disabled,
    className,
  });
  const {
    open,
    query,
    setQuery,
    setHighlightedIndex,
    inputRef,
    listRef,
    selectedOption,
    filteredOptions,
    effectiveHighlightedIndex,
    handleOpenChange,
    handleSelect,
    handleKeyDown,
    resolvedPlaceholder,
    resolvedSearchPlaceholder,
    resolvedEmptyMessage,
  } = m0;

  return (
    <PopoverPrimitive.Root modal open={open} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-2 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {kind === "group" ? (
              <Users className="size-3.5 shrink-0 text-muted-foreground" />
            ) : (
              kind === "user" && (
                <User className="size-3.5 shrink-0 text-muted-foreground" />
              )
            )}
            {selectedOption ? (
              <span className="flex min-w-0 items-baseline gap-1.5 truncate">
                <span className="truncate font-medium text-foreground">
                  {selectedOption.label}
                </span>
                {selectedOption.subtitle && (
                  <span className="hidden truncate font-mono text-[11px] text-muted-foreground sm:inline">
                    {selectedOption.subtitle}
                  </span>
                )}
              </span>
            ) : (
              <span className="truncate text-muted-foreground">
                {resolvedPlaceholder}
              </span>
            )}
          </span>

          <span className="flex shrink-0 items-center gap-1">
            {clearable && selectedOption && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Limpiar selección"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange("");
                  }
                }}
                className="flex size-4 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </span>
            )}
            <ChevronsUpDown className="size-3.5 opacity-50" />
          </span>
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-[260px] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          {/* Buscador integrado */}
          <div className="flex items-center gap-2 border-b border-border/70 px-2.5 py-2">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={resolvedSearchPlaceholder}
              className="h-6 w-full min-w-0 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  setQuery("");
                  setHighlightedIndex(0);
                  inputRef.current?.focus({ preventScroll: true });
                }}
                className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Lista de resultados */}
          <div
            ref={listRef}
            role="listbox"
            className="max-h-60 overflow-y-auto p-1"
          >
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                {query.trim()
                  ? `Sin resultados para "${query.trim()}".`
                  : resolvedEmptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt, index) => {
                const isSelected = opt.value === value;
                const isHighlighted = index === effectiveHighlightedIndex;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-option-index={index}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-xs transition-colors outline-none",
                      isHighlighted && "bg-accent text-accent-foreground",
                      isSelected && !isHighlighted && "bg-primary/6",
                    )}
                  >
                    {kind !== "option" && (
                      <div
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-md",
                          kind === "group"
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {kind === "group" ? (
                          <Users className="size-3" />
                        ) : (
                          <User className="size-3" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-foreground">
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-[11px] text-muted-foreground">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.subtitle && (
                        <div className="truncate font-mono text-[11px] text-muted-foreground">
                          {opt.subtitle}
                        </div>
                      )}
                    </div>

                    <Check
                      className={cn(
                        "size-3.5 shrink-0 text-primary transition-opacity",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                  </button>
                );
              })
            )}
          </div>

          {/* Pie con contador de resultados */}
          <div className="flex items-center justify-between border-t border-border/70 bg-muted/25 px-2.5 py-1.5 text-[11px] text-muted-foreground">
            <span className="tabular-nums">
              {filteredOptions.length} de {options.length} {KIND_UNITS[kind]}
            </span>
            <span>↑↓ navegar · Enter elegir</span>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
