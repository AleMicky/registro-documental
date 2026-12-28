import type { BulkRowItem } from "../../types";
import { getCellDisplayValue } from "../carga-masiva.utils/buildBulkColumns";
import {
  COLUMNA_ARCHIVO,
  COLUMNA_ID,
  type ColumnaPlantilla,
  HOJA_DATOS,
} from "./columnas-plantilla";
import {
  escribirInstrucciones,
  agregarObservaciones,
  formatearDatos,
  formatearOpciones,
} from "./formato-plantilla";

function textoInicial(row: BulkRowItem, columna: ColumnaPlantilla) {
  const { col, opciones, multiple } = columna;
  const valor = getCellDisplayValue(row, col);
  const etiqueta = (codigo: string) =>
    opciones?.find((o) => o.value === codigo)?.label ?? codigo;
  if (multiple) return valor.split(",").map((v) => etiqueta(v.trim())).join(", ");
  if (col.campo?.tipoControl === "FECHA") {
    return valor.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
  }
  return etiqueta(valor);
}

/** Libro con una fila por archivo, listas desplegables y los valores actuales. */
export async function generarPlantilla(
  rows: BulkRowItem[],
  columnas: ColumnaPlantilla[],
  observaciones: string[],
): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  const datos = libro.addWorksheet(HOJA_DATOS, {
    views: [{ state: "frozen", xSplit: 2, ySplit: 1 }],
  });
  const listas = libro.addWorksheet("Opciones");
  escribirInstrucciones(libro.addWorksheet("Instrucciones"));

  datos.columns = [
    { header: COLUMNA_ID, width: 10, hidden: true },
    { header: COLUMNA_ARCHIVO },
    ...columnas.map((c) => ({
      header: c.encabezado,
      // Formato texto: Excel no convierte códigos ni fechas.
      style: { numFmt: "@" },
    })),
  ];
  for (const row of rows) {
    datos.addRow([
      row.id,
      row.file.name,
      ...columnas.map((c) => textoInicial(row, c)),
    ]);
  }

  let columnaLista = 0;
  columnas.forEach((columna, indice) => {
    const { opciones, multiple, encabezado } = columna;
    if (!opciones?.length) return;
    columnaLista += 1;
    const destino = listas.getColumn(columnaLista);
    destino.width = 40;
    destino.values = [
      multiple ? `${encabezado} (varias, separadas por coma)` : encabezado,
      ...opciones.map((o) => o.label),
    ];
    if (multiple) return;
    const letra = destino.letter;
    for (let fila = 2; fila <= rows.length + 1; fila += 1) {
      datos.getCell(fila, indice + 3).dataValidation = {
        type: "list",
        allowBlank: true,
        showErrorMessage: true,
        formulae: [`Opciones!$${letra}$2:$${letra}$${opciones.length + 1}`],
      };
    }
  });
  formatearDatos(datos, columnas);
  if (columnaLista > 0) formatearOpciones(listas);
  agregarObservaciones(datos, columnas.length + 3, observaciones);

  return new Blob([await libro.xlsx.writeBuffer()], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
