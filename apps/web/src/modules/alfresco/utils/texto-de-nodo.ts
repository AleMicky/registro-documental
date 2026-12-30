/** Propiedad de texto de un nodo; undefined si falta o está vacía. */
export function textoDeNodo(
  nodo: { properties?: Record<string, unknown> },
  propiedad: "cm:title" | "cm:description",
): string | undefined {
  const valor = nodo.properties?.[propiedad];
  return typeof valor === "string" ? valor.trim() || undefined : undefined;
}
