import type { Fill, Worksheet } from "exceljs";
import type { ColumnaPlantilla } from "./columnas-plantilla";

const AZUL = "FF1F4E78";
const NARANJA = "FFC55A11";
const GRIS = "FFF2F2F2";
const AMARILLO = "FFFFF2CC";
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

/** Naranja: obligatorio; gris: no se edita; amarillo: falta completar. */
export function formatearDatos(hoja: Worksheet, columnas: ColumnaPlantilla[]) {
  // Las dos primeras son el ID oculto y el nombre del archivo.
  formatoCabecera(hoja, (n) =>
    columnas[n - 3]?.col.required ? NARANJA : AZUL,
  );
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

/** Columna informativa al final; la importación la ignora. */
export function agregarObservaciones(
  hoja: Worksheet,
  columna: number,
  textos: string[],
) {
  hoja.getColumn(columna).width = 60;
  ["Observaciones", ...textos].forEach((texto, i) => {
    const celda = hoja.getCell(i + 1, columna);
    celda.value = texto;
    celda.border = BORDES;
    celda.font = { size: 9, bold: i === 0 };
    celda.alignment = { vertical: "middle", wrapText: true };
  });
}

export function formatearOpciones(hoja: Worksheet) {
  formatoCabecera(hoja, () => AZUL);
}

export function escribirInstrucciones(hoja: Worksheet) {
  hoja.getColumn(1).width = 90;
  hoja.addRows(
    [
      "Cómo llenar la plantilla",
      "1. Complete los datos en la hoja \"Datos\", una fila por archivo.",
      "2. Las columnas naranjas (*) son obligatorias; en amarillo, lo que falta.",
      "3. No cambie los nombres de archivo ni los títulos de las columnas.",
      "4. Las fechas van como dd/mm/aaaa.",
      "5. Para varias opciones, sepárelas con coma (vea la hoja \"Opciones\").",
      "6. Guarde el archivo y súbalo en Carga masiva.",
    ].map((texto) => [texto]),
  );
  hoja.getRow(1).font = { bold: true, size: 14, color: { argb: AZUL } };
  hoja.eachRow((fila) => {
    fila.alignment = { wrapText: true, vertical: "top" };
  });
}
