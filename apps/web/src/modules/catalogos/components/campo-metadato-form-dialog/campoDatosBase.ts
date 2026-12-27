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
