/** Grupos con los que se ordenan los campos. `grupo` es texto libre en BD. */
export const CAMPO_GRUPOS = [
  {
    value: "CLASIFICACION",
    label: "Clasificación",
    help: "Para ubicar y filtrar el documento.",
  },
  {
    value: "METADATOS",
    label: "Datos del documento",
    help: "Información descriptiva.",
  },
  {
    value: "APROBACION",
    label: "Aprobación",
    help: "Quién elaboró, revisó y aprobó.",
  },
  {
    value: "EXPEDIENTE",
    label: "Expediente",
    help: "Datos de la carpeta o proyecto.",
  },
] as const;

/** Valor de `grupo` de un campo que no pertenece a ninguna sección. */
export const SIN_SECCION = "METADATOS";

/** Nombre visible de una sección, sea de las base o creada por el usuario. */
export function etiquetaSeccion(grupo: string): string {
  const base = CAMPO_GRUPOS.find((g) => g.value === grupo);
  return base?.label ?? grupo.charAt(0) + grupo.slice(1).toLowerCase();
}

/** "Número de contrato" -> "numeroDeContrato". */
export function claveDesdeEtiqueta(etiqueta: string): string {
  return etiqueta
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word, i) =>
      i === 0
        ? word.toLowerCase()
        : word[0].toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join("")
    .replace(/^[0-9]+/, "")
    .slice(0, 60);
}
