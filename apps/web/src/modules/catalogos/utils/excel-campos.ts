import {
  admiteOpciones,
  sugerirTipo,
  TIPOS_LOTE,
} from "../components/campos-lote/camposLote.shared";
import { SIN_SECCION } from "../components/campo-metadato-form-dialog/campoDatosBase";
import { escribirInstruccionesCampos } from "./excel-campos-instrucciones";
import type { CampoLoteFila } from "../schemas/campos-lote.schema";

export interface SeccionOpcion {
  value: string;
  label: string;
}

const HOJA = "Campos";
const FILAS_PLANTILLA = 100;
const COLUMNAS = [
  { header: "Nombre del campo", width: 40 },
  { header: "Tipo", width: 32 },
  { header: "Sección", width: 28 },
  { header: "Obligatorio (Sí/No)", width: 22 },
  { header: "Opciones (solo selección, separadas por coma)", width: 60 },
];

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/** Plantilla vacía con listas desplegables para tipo, sección y obligatorio. */
export async function generarPlantillaCampos(
  secciones: SeccionOpcion[],
): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet(HOJA, {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  escribirInstruccionesCampos(
    libro.addWorksheet("Instrucciones"),
    COLUMNAS.map((c) => c.header),
  );
  const opciones = libro.addWorksheet("Listas", { state: "hidden" });
  hoja.columns = COLUMNAS;
  hoja.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  hoja.getRow(1).eachCell((celda) => {
    celda.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1F4E78" },
    };
  });

  const listas = [
    TIPOS_LOTE.map((t) => t.label as string),
    secciones.map((s) => s.label),
    ["Sí", "No"],
  ];
  listas.forEach((valores, i) => {
    const columna = opciones.getColumn(i + 1);
    columna.values = valores;
    const formula = `Listas!$${columna.letter}$1:$${columna.letter}$${valores.length}`;
    for (let fila = 2; fila <= FILAS_PLANTILLA + 1; fila += 1) {
      hoja.getCell(fila, i + 2).dataValidation = {
        type: "list",
        allowBlank: true,
        showErrorMessage: true,
        formulae: [formula],
      };
    }
  });

  return new Blob([await libro.xlsx.writeBuffer()], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

/**
 * Acepta la plantilla o cualquier Excel: sin la cabecera "Nombre…", la primera
 * columna se toma como lista de nombres.
 */
export async function leerExcelCampos(
  archivo: Blob,
  secciones: SeccionOpcion[],
): Promise<{ filas: CampoLoteFila[]; avisos: string[] }> {
  const { default: ExcelJS } = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(await archivo.arrayBuffer());
  const hoja = libro.getWorksheet(HOJA) ?? libro.worksheets[0];
  if (!hoja) throw new Error("El Excel no tiene hojas.");

  const cabeceras: string[] = [];
  hoja.getRow(1).eachCell((celda, n) => {
    cabeceras[n] = normalizar(celda.text);
  });
  const columna = (inicio: string) =>
    cabeceras.findIndex((c) => c?.startsWith(inicio));
  const conCabecera = columna("nombre") > 0;
  const colNombre = conCabecera ? columna("nombre") : 1;
  const colTipo = columna("tipo");
  const colSeccion = columna("seccion");
  const colObligatorio = columna("obligatorio");
  const colOpciones = columna("opciones");

  const filas: CampoLoteFila[] = [];
  const avisos: string[] = [];
  for (let n = conCabecera ? 2 : 1; n <= hoja.rowCount; n += 1) {
    const fila = hoja.getRow(n);
    const leer = (col: number) =>
      col > 0 ? fila.getCell(col).text.trim() : "";
    const etiqueta = leer(colNombre);
    if (!etiqueta) continue;

    const buscar = <T extends { value: string; label: string }>(
      texto: string,
      lista: readonly T[],
      nombre: string,
    ): T | undefined => {
      if (!texto) return undefined;
      const norm = normalizar(texto);
      const hallado = lista.find((o) =>
        [o.value, o.label].some((v) => normalizar(v) === norm),
      );
      if (!hallado) {
        avisos.push(`Fila ${n}: ${nombre} "${texto}" no existe.`);
      }
      return hallado;
    };

    const tipo = buscar(leer(colTipo), TIPOS_LOTE, "el tipo");
    const seccion = buscar(leer(colSeccion), secciones, "la sección");
    const opciones = leer(colOpciones);
    // Con opciones y sin tipo, es una lista de selección única.
    const tipoControl =
      (tipo?.value as CampoLoteFila["tipoControl"]) ??
      (opciones ? "SELECCION" : sugerirTipo(etiqueta));
    if (opciones && !admiteOpciones(tipoControl)) {
      avisos.push(
        `Fila ${n}: las opciones solo valen para tipos de selección.`,
      );
    }
    filas.push({
      etiqueta,
      tipoControl,
      opciones: admiteOpciones(tipoControl) ? opciones : "",
      grupo: seccion?.value ?? SIN_SECCION,
      obligatorio: ["si", "s", "x", "1", "true"].includes(
        normalizar(leer(colObligatorio)),
      ),
    });
  }

  return { filas, avisos };
}
