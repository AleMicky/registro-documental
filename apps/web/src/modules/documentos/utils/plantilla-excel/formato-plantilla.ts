import type { Fill, Worksheet } from "exceljs";
import type { ColumnaPlantilla } from "./columnas-plantilla";

const AZUL = "FF1F4E78";
const NARANJA = "FFC55A11";
const GRIS = "FFF2F2F2";
const AMARILLO = "FFFFF2CC";
const VERDE = "FF375623";
const VERDE_CLARO = "FFE2EFDA";
const BORDE = { style: "thin", color: { argb: "FFBFBFBF" } } as const;
const BORDES = { top: BORDE, left: BORDE, bottom: BORDE, right: BORDE };

const relleno = (argb: string): Fill => ({
  type: "pattern",
  pattern: "solid",
  fgColor: { argb },
});

function formatoCabecera(hoja: Worksheet, color: (col: number) => string) {
  const cabecera = hoja.getRow(1);
  cabecera.height = 18;
  cabecera.eachCell((celda, col) => {
    celda.fill = relleno(color(col));
    celda.font = { bold: true, size: 9, color: { argb: "FFFFFFFF" } };
    celda.alignment = { vertical: "middle" };
    celda.border = BORDES;
  });
}

/**
 * Verde: se elige de una lista. En las demás, naranja: obligatorio y amarillo:
 * falta completar. Gris: no se edita.
 */
export function formatearDatos(hoja: Worksheet, columnas: ColumnaPlantilla[]) {
  // Las dos primeras son el ID oculto y el nombre del archivo.
  formatoCabecera(hoja, (n) => {
    const columna = columnas[n - 3];
    if (columna?.opciones) return VERDE;
    return columna?.col.required ? NARANJA : AZUL;
  });
  columnas.forEach(({ col }, i) => {
    if (col.campo?.tipoControl !== "FECHA") return;
    hoja.getCell(1, i + 3).note = "Formato: dd/mm/aaaa";
  });

  for (let n = 2; n <= hoja.rowCount; n += 1) {
    const fila = hoja.getRow(n);
    for (let c = 2; c <= columnas.length + 2; c += 1) {
      const celda = fila.getCell(c);
      celda.border = BORDES;
      celda.font = { size: 9 };
      celda.alignment = { vertical: "middle" };
      if (c === 2) celda.fill = relleno(GRIS);
      else if (columnas[c - 3].opciones) celda.fill = relleno(VERDE_CLARO);
      else if (columnas[c - 3].col.required && !celda.text) {
        celda.fill = relleno(AMARILLO);
      }
    }
  }

  // Cada columna mide lo que su texto más largo; el filtro pide algo de margen.
  for (let c = 2; c <= columnas.length + 2; c += 1) {
    let largo = 0;
    hoja.getColumn(c).eachCell((celda) => {
      largo = Math.max(largo, celda.text.length);
    });
    hoja.getColumn(c).width = Math.min(40, Math.max(12, largo + 3));
  }

  hoja.autoFilter = {
    from: { row: 1, column: 2 },
    to: { row: hoja.rowCount, column: columnas.length + 2 },
  };
  hoja.pageSetup = { orientation: "landscape", fitToPage: true, fitToHeight: 0 };
}

export function formatearOpciones(hoja: Worksheet) {
  formatoCabecera(hoja, () => AZUL);
}
