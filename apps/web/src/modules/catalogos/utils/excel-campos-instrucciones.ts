import type { Worksheet } from "exceljs";
import { TIPOS_LOTE } from "../components/campos-lote/camposLote.shared";

const tipo = (value: string) =>
  TIPOS_LOTE.find((t) => t.value === value)?.label ?? value;

const PASOS = [
  "1. Escriba un campo por fila en la hoja «Campos». Solo el nombre es obligatorio.",
  "2. Si deja el tipo vacío, se sugiere por el nombre; con opciones, es selección única.",
  "3. Opciones: separadas por coma. Use CODIGO=Nombre para guardar un código corto.",
  "4. El código admite 60 caracteres y no se repite dentro del mismo campo.",
  "5. Guarde el archivo y súbalo con «Importar Excel».",
  "Los ejemplos de abajo son solo una guía: esta hoja no se importa.",
];

const EJEMPLOS = [
  [
    "Especialidad",
    tipo("SELECCION"),
    "",
    "Sí",
    "CIV=Civil, ELE=Eléctrica, MEC=Mecánica",
  ],
  ["Turno", tipo("SELECCION"), "", "No", "Mañana, Tarde, Noche"],
  [
    "Áreas involucradas",
    tipo("SELECCION_MULTIPLE"),
    "",
    "No",
    "LEG=Legal, FIN=Finanzas",
  ],
  ["Número de contrato", tipo("TEXTO"), "", "Sí", ""],
  ["Fecha de firma", tipo("FECHA"), "", "No", ""],
  ["Monto", tipo("NUMERO"), "", "No", ""],
];

export function escribirInstruccionesCampos(
  hoja: Worksheet,
  cabeceras: string[],
) {
  [22, 32, 18, 22, 60].forEach((ancho, i) => {
    hoja.getColumn(i + 1).width = ancho;
  });
  for (const paso of PASOS) {
    const fila = hoja.addRow([paso]);
    hoja.mergeCells(fila.number, 1, fila.number, cabeceras.length);
  }
  hoja.addRow([]);
  const titulo = hoja.addRow(cabeceras);
  titulo.font = { bold: true, color: { argb: "FFFFFFFF" } };
  titulo.eachCell((celda) => {
    celda.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFC55A11" },
    };
  });
  hoja.addRows(EJEMPLOS);
}
