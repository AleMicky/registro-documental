export interface AuthorityAutocompleteOption {
  value: string;
  label: string;
  subtitle?: string;
  keywords?: string;
  badge?: string;
}

export interface AuthorityAutocompleteProps {
  kind: "group" | "user" | "option";
  id?: string;
  options: AuthorityAutocompleteOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  /** Muestra el botón para vaciar la selección. */
  clearable?: boolean;
  className?: string;
  /** No cierra la lista al elegir (selección múltiple). */
  keepOpen?: boolean;
}

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
