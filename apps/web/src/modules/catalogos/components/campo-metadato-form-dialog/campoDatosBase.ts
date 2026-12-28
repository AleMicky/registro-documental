import { CAMPO_CODIGO, CAMPO_FECHA } from "../../types/campos-base";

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

/**
 * Campos base arriba, luego las secciones base y las propias, y al final los
 * que no tienen sección: así uno recién creado aparece abajo. Dentro de cada
 * grupo se respeta el orden recibido.
 */
export function agruparPorSeccion<T extends { clave: string; grupo: string }>(
  campos: T[],
) {
  const esBase = (c: T) => c.clave === CAMPO_CODIGO || c.clave === CAMPO_FECHA;
  const resto = campos.filter((c) => !esBase(c));
  const secciones = new Set<string>([
    ...CAMPO_GRUPOS.map((g) => g.value),
    ...resto.map((c) => c.grupo),
  ]);
  secciones.delete(SIN_SECCION);
  const grupos = [
    { value: "BASE", titulo: null, items: campos.filter(esBase) },
    ...[...secciones].map((value) => ({
      value,
      titulo: etiquetaSeccion(value),
      items: resto.filter((c) => c.grupo === value),
    })),
  ];
  const haySecciones = grupos.slice(1).some((g) => g.items.length > 0);
  grupos.push({
    value: SIN_SECCION,
    // Sin secciones antes no hace falta separarlos con un encabezado.
    titulo: haySecciones ? "Otros campos" : null,
    items: resto.filter((c) => c.grupo === SIN_SECCION),
  });
  return grupos.filter((grupo) => grupo.items.length > 0);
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
