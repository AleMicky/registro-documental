import { cumpleCondiciones } from "@/modules/catalogos/components/campo-opciones/filtrar-opciones";
import type { BulkRowItem } from "../types";
import { getCellDisplayValue } from "./carga-masiva.utils/buildBulkColumns";
import { normalizeLookup } from "./carga-masiva.utils/validateBulkRows";
import type { ColumnaPlantilla } from "./plantilla-excel/columnas-plantilla";

const normalizar = (texto: string) =>
  normalizeLookup(texto.replace(/[_\s-]+/g, " "));

/**
 * Si una carpeta se llama como una opción de un campo (código o nombre), ese
 * es el valor del archivo. Gana la carpeta más cercana al archivo.
 */
export function datosDeCarpeta(
  row: BulkRowItem,
  columnas: ColumnaPlantilla[],
): Record<string, string> {
  const datos: Record<string, string> = {};
  const carpetas = [...(row.carpetas ?? [])].reverse().map(normalizar);
  if (carpetas.length === 0) return datos;

  // En orden de columnas: una opción puede depender de una anterior.
  for (const { col, opciones, multiple, dependientes } of columnas) {
    if (!opciones || col.campo?.tipoControl === "BOOLEANO") continue;
    const actual = { ...row, deCarpeta: datos };
    const valores = Object.fromEntries(
      columnas.map((c) => [c.col.key, getCellDisplayValue(actual, c.col)]),
    );
    const hallados = carpetas.flatMap((carpeta) =>
      opciones
        .filter((o) =>
          [o.value, o.label, o.label.split(" — ")[1] ?? ""].some(
            (texto) => normalizar(texto) === carpeta,
          ),
        )
        .filter((o) => {
          const regla = dependientes.find((d) => d.codigo === o.value);
          return !regla || cumpleCondiciones(regla, valores);
        })
        .map((o) => o.value),
    );
    if (hallados.length === 0) continue;
    datos[col.key] = multiple ? [...new Set(hallados)].join(", ") : hallados[0];
  }
  return datos;
}
