import { cumpleCondiciones } from "@/modules/catalogos/components/campo-opciones/filtrar-opciones";
import type { BulkRowItem } from "../../types";
import {
  applyCellValueToRow,
  getCellDisplayValue,
} from "../carga-masiva.utils/buildBulkColumns";
import { normalizeLookup } from "../carga-masiva.utils/validateBulkRows";
import {
  COLUMNA_ARCHIVO,
  COLUMNA_ID,
  type ColumnaPlantilla,
  HOJA_DATOS,
} from "./columnas-plantilla";

export interface ResultadoImportacion {
  rows: BulkRowItem[];
  filas: number;
  avisos: string[];
}

function textoDeCelda(
  valor: unknown,
  texto: string,
  { col }: ColumnaPlantilla,
): string {
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  // Excel puede dejar la fecha como número de serie (días desde 1899-12-30).
  if (col.campo?.tipoControl === "FECHA" && typeof valor === "number") {
    return new Date(Date.UTC(1899, 11, 30) + valor * 86_400_000)
      .toISOString()
      .slice(0, 10);
  }
  return texto.trim();
}

/** Código de la lista, fecha ISO o texto; null si no se reconoce. */
function convertir(texto: string, columna: ColumnaPlantilla): string | null {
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

/** Como el formulario: no admite opciones que dependen de otro valor. */
function sinCombinacionesInvalidas(
  row: BulkRowItem,
  previa: BulkRowItem,
  columnas: ColumnaPlantilla[],
  avisar: (mensaje: string) => void,
): BulkRowItem {
  return columnas.reduce((actual, { col, dependientes }) => {
    const elegido = getCellDisplayValue(actual, col);
    if (!elegido || elegido === getCellDisplayValue(previa, col)) return actual;
    const valores = Object.fromEntries(
      columnas.map((c) => [c.col.key, getCellDisplayValue(actual, c.col)]),
    );
    const invalido = elegido.split(",").some((codigo) => {
      const opcion = dependientes.find((o) => o.codigo === codigo.trim());
      return opcion && !cumpleCondiciones(opcion, valores);
    });
    if (!invalido) return actual;
    avisar(`${col.label}: "${elegido}" no corresponde a los otros datos.`);
    return applyCellValueToRow(actual, col, getCellDisplayValue(previa, col));
  }, row);
}

/** Aplica el Excel llenado; las celdas vacías no borran lo que ya había. */
export async function leerPlantilla(
  archivo: File,
  rows: BulkRowItem[],
  columnas: ColumnaPlantilla[],
): Promise<ResultadoImportacion> {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(await archivo.arrayBuffer());
  const hoja = libro.getWorksheet(HOJA_DATOS);
  if (!hoja) throw new Error(`El Excel no tiene la hoja "${HOJA_DATOS}".`);

  const posicion = new Map<string, number>();
  hoja.getRow(1).eachCell((celda, n) => posicion.set(celda.text.trim(), n));
  const colId = posicion.get(COLUMNA_ID);
  const colArchivo = posicion.get(COLUMNA_ARCHIVO);
  if (!colArchivo) {
    throw new Error("Usa la plantilla descargada desde esta pantalla.");
  }

  const avisos = columnas
    .filter((c) => !posicion.has(c.encabezado))
    .map((c) => `Falta la columna "${c.encabezado}".`);
  const nuevas = new Map(rows.map((r) => [r.id, r]));
  let filas = 0;

  for (let n = 2; n <= hoja.rowCount; n += 1) {
    const fila = hoja.getRow(n);
    const nombre = fila.getCell(colArchivo).text.trim();
    if (!nombre) continue;
    const id = colId ? fila.getCell(colId).text : "";
    const porNombre = rows.filter((r) => r.file.name === nombre);
    let row =
      nuevas.get(id) ?? (porNombre.length === 1 ? porNombre[0] : undefined);
    if (!row) {
      avisos.push(`Fila ${n}: "${nombre}" no está en esta carga.`);
      continue;
    }
    if (row.status === "success" || row.status === "uploading") continue;

    const previa = row;
    for (const columna of columnas) {
      const indice = posicion.get(columna.encabezado);
      if (!indice) continue;
      const celda = fila.getCell(indice);
      const texto = textoDeCelda(celda.value, celda.text, columna);
      if (!texto) continue;
      const valor = convertir(texto, columna);
      if (valor === null) {
        avisos.push(
          `Fila ${n}, ${columna.col.label}: "${texto}" no es un valor válido.`,
        );
      } else if (valor !== getCellDisplayValue(row, columna.col)) {
        row = applyCellValueToRow(row, columna.col, valor);
      }
    }
    row = sinCombinacionesInvalidas(row, previa, columnas, (mensaje) =>
      avisos.push(`Fila ${n}, ${mensaje}`),
    );
    nuevas.set(row.id, row);
    filas += 1;
  }

  return { rows: rows.map((r) => nuevas.get(r.id) ?? r), filas, avisos };
}
