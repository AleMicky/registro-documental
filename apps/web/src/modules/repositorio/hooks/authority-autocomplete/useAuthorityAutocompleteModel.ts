import { useEffect, useMemo, useRef, useState } from "react";
import {
  type AuthorityAutocompleteProps,
  normalizeText,
} from "@/modules/repositorio/components/authority-autocomplete/AuthorityAutocomplete.shared";

const KIND_TEXTS = {
  group: {
    placeholder: "Buscar o elegir grupo...",
    search: "Escribe nombre o ID de grupo...",
    empty: "No se encontraron grupos.",
  },
  user: {
    placeholder: "Buscar o elegir usuario...",
    search: "Escribe nombre, @usuario o correo...",
    empty: "No se encontraron usuarios.",
  },
  option: {
    placeholder: "Buscar o elegir...",
    search: "Escribe para buscar...",
    empty: "No hay opciones disponibles.",
  },
};

export function useAuthorityAutocompleteModel({
  kind,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  keepOpen = false,
}: AuthorityAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );
  const filteredOptions = useMemo(() => {
    const clean = normalizeText(query.trim());
    if (!clean) return options;
    const tokens = clean.split(/\s+/).filter(Boolean);
    return options.filter((opt) => {
      const haystack = normalizeText(
        `${opt.label} ${opt.subtitle ?? ""} ${opt.value} ${opt.keywords ?? ""}`,
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [options, query]);
  const effectiveHighlightedIndex =
    filteredOptions.length === 0
      ? -1
      : Math.min(highlightedIndex, filteredOptions.length - 1);
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);
  useEffect(() => {
    if (!open || effectiveHighlightedIndex < 0) return;
    const container = listRef.current;
    const item = container?.querySelector<HTMLElement>(
      `[data-option-index="${effectiveHighlightedIndex}"]`,
    );
    if (!container || !item) return;
    // Solo se desplaza la lista: scrollIntoView arrastraría también la página.
    const lista = container.getBoundingClientRect();
    const opcion = item.getBoundingClientRect();
    if (opcion.top < lista.top) {
      container.scrollTop -= lista.top - opcion.top;
    } else if (opcion.bottom > lista.bottom) {
      container.scrollTop += opcion.bottom - lista.bottom;
    }
  }, [effectiveHighlightedIndex, open]);
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setQuery("");
      const idx = options.findIndex((o) => o.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    }
  };
  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    if (keepOpen) return;
    setOpen(false);
    setQuery("");
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightedIndex((prev) => (prev + 1) % filteredOptions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightedIndex((prev) =>
        prev <= 0 ? filteredOptions.length - 1 : prev - 1,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredOptions[effectiveHighlightedIndex];
      if (target) {
        handleSelect(target.value);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };
  const texts = KIND_TEXTS[kind];
  const resolvedPlaceholder = placeholder ?? texts.placeholder;
  const resolvedSearchPlaceholder = searchPlaceholder ?? texts.search;
  const resolvedEmptyMessage = emptyMessage ?? texts.empty;

  return {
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
  };
}
