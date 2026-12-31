import type { AuthorityAutocompleteOption } from "@/modules/repositorio/components/AuthorityAutocomplete";

/**
 * Añade a cada opción cuántos documentos tiene, de más a menos. Las que no
 * tienen ninguno quedan al final o se quitan (`ocultarVacias`).
 */
export function opcionesConConteo(
  options: AuthorityAutocompleteOption[],
  conteo: Record<string, number> | undefined,
  elegidas: string[],
  ocultarVacias = false,
): AuthorityAutocompleteOption[] {
  // Mientras no hay conteos se ofrecen todas.
  if (!conteo) return options;
  const total = (o: AuthorityAutocompleteOption) =>
    conteo[o.value.toUpperCase()] ?? 0;

  return options
    .filter((o) => !ocultarVacias || total(o) > 0 || elegidas.includes(o.value))
    .map((o) => ({ ...o, badge: String(total(o)) }))
    .sort((a, b) => total(b) - total(a));
}
