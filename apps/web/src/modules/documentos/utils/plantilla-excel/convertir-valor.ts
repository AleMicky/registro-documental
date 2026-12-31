import { normalizeLookup } from "../carga-masiva.utils/normalizeLookup";
import type { ColumnaPlantilla } from "./columnas-plantilla";

/** Código de la lista, fecha ISO o texto; null si no se reconoce. */
export function convertirValor(
  texto: string,
  columna: ColumnaPlantilla,
): string | null {
  const { col, opciones, multiple } = columna;
  if (opciones) {
    const buscar = (parte: string) => {
      const norm = normalizeLookup(parte);
      return opciones.find((o) =>
        [o.value, o.label, o.label.split(" — ")[1] ?? ""].some(
          (t) => normalizeLookup(t) === norm,
        ),
      )?.value;
    };
    if (!multiple) return buscar(texto) ?? null;
    const codigos = texto.split(",").filter((p) => p.trim()).map(buscar);
    return codigos.every(Boolean) ? codigos.join(", ") : null;
  }
  if (col.campo?.tipoControl === "FECHA") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
    const [, d, m, a] = texto.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/) ?? [];
    return a ? `${a}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : null;
  }
  return texto;
}
