import { describe, expect, test } from "bun:test";
import type { BulkColumnDef, BulkRowItem } from "../types";
import {
  applyCellValueToRow,
  celdaVacia,
  coercePastedCellValue,
  validateBulkRows,
} from "./carga-masiva.utils";
import { deshacerCambio } from "./carga-masiva.utils/deshacerCambio";
import { pasoInicial } from "./carga-masiva.utils/pasoInicial";
import type { ColumnaPlantilla } from "./plantilla-excel/columnas-plantilla";

const fila = (id: string, extra: Partial<BulkRowItem> = {}): BulkRowItem => ({
  id,
  file: new File([], `${id}.pdf`),
  titulo: id,
  metadatos: {},
  delArchivo: {},
  status: "pending",
  errorMessage: null,
  createdDocumento: null,
  ...extra,
});

const tipo: BulkColumnDef = {
  key: "tipoDocumental",
  label: "Tipo",
  kind: "select",
};
const columnaTipo: ColumnaPlantilla = {
  col: tipo,
  encabezado: "Tipo",
  opciones: [{ value: "INF", label: "INF — Informe" }],
  multiple: false,
  dependientes: [],
};
const fecha = {
  key: "fecha",
  label: "Fecha",
  kind: "campo",
  campo: { tipoControl: "FECHA" },
  relleno: { fecha: "2026-01-01" },
} as unknown as BulkColumnDef;
const columnaFecha: ColumnaPlantilla = {
  col: fecha,
  encabezado: "Fecha",
  opciones: null,
  multiple: false,
  dependientes: [],
};

describe("valores pegados", () => {
  test("reconoce código o nombre y fechas de Excel", () => {
    expect(coercePastedCellValue(" informe ", columnaTipo)).toBe("INF");
    expect(coercePastedCellValue("5/3/2026", columnaFecha)).toBe("2026-03-05");
  });

  test("lo desconocido se conserva y se marca", () => {
    const valor = coercePastedCellValue("Oficio", columnaTipo);
    expect(valor).toBe("Oficio");
    const row = applyCellValueToRow(fila("a"), tipo, valor);
    expect(validateBulkRows([row], [columnaTipo]).a.tipoDocumental).toContain(
      "Oficio",
    );
  });

  test("marca fechas imposibles", () => {
    const row = applyCellValueToRow(fila("a"), fecha, "2026-02-31");
    expect(validateBulkRows([row], [columnaFecha]).a.fecha).toBeDefined();
  });
});

test("la fecha de relleno cuenta como vacía", () => {
  expect(celdaVacia(fila("a"), fecha)).toBe(true);
  expect(celdaVacia(fila("a", { metadatos: { fecha: "x" } }), fecha)).toBe(
    false,
  );
});

describe("deshacer", () => {
  test("restaura el valor sin perder lo editado después", () => {
    const antes = [fila("a", { metadatos: { x: "1" } }), fila("b")];
    const despues = antes.map((r) => applyCellValueToRow(r, tipo, "INF"));
    const actuales = [
      { ...despues[0], metadatos: { ...despues[0].metadatos, x: "2" } },
      applyCellValueToRow(despues[1], tipo, "ACT"),
      fila("nueva"),
    ];
    const r = deshacerCambio(actuales, { texto: "", antes, despues });
    expect(r.map((f) => f.metadatos)).toEqual([
      { x: "2" },
      { tipoDocumental: "ACT" },
      {},
    ]);
  });

  test("devuelve las filas quitadas a su lugar y respeta lo registrado", () => {
    const antes = [fila("a"), fila("b"), fila("c")];
    const despues = [antes[0], antes[2]];
    const actuales = [fila("a", { status: "success" }), antes[2]];
    const r = deshacerCambio(actuales, { texto: "", antes, despues });
    expect(r.map((f) => f.id)).toEqual(["a", "b", "c"]);
    expect(r[0].status).toBe("success");
  });
});

test("paso en el que se abre la página", () => {
  const base = { isUploading: false, hayDestino: false, haySoltados: false };
  const abrir = (rows: BulkRowItem["status"][], extra = {}) =>
    pasoInicial({ ...base, rows: rows.map((status) => ({ status })), ...extra });
  expect(abrir([])).toBe(1);
  expect(abrir([], { hayDestino: true })).toBe(2);
  expect(abrir(["pending", "success"])).toBe(3);
  expect(abrir(["error", "success"])).toBe(4);
  expect(abrir(["uploading", "pending"], { isUploading: true })).toBe(4);
  expect(abrir(["success"], { haySoltados: true })).toBe(2);
});
