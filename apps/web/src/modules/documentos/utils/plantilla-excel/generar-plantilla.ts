import type { BulkRowItem } from "../../types";
import {
  COLUMNA_ARCHIVO,
  COLUMNA_ID,
  type ColumnaPlantilla,
  HOJA_DATOS,
} from "./columnas-plantilla";
import {
  formatearDatos,
  formatearOpciones,
} from "./formato-plantilla";

/** Una fila por archivo, con su nombre, su título y los demás en blanco. */
export async function generarPlantilla(
  rows: BulkRowItem[],
  columnas: ColumnaPlantilla[],
): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  const datos = libro.addWorksheet(HOJA_DATOS, {
    views: [{ state: "frozen", xSplit: 2, ySplit: 1 }],
  });
  const listas = libro.addWorksheet("Opciones");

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
      // Solo el título viene puesto; los demás metadatos van en blanco.
      ...columnas.map((c) => (c.col.key === "titulo" ? row.titulo : "")),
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
  // Solo la selección múltiple obliga a ver las opciones para escribirlas.
  if (!columnas.some((c) => c.multiple)) listas.state = "hidden";

  return new Blob([await libro.xlsx.writeBuffer()], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
