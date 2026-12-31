import { describe, expect, test } from "bun:test";
import type { BulkColumnDef, BulkRowItem } from "../types";
import {
  applyCellValueToRow,
  getCellDisplayValue,
} from "./carga-masiva.utils";
import {
  aplicarSugerenciaAFila,
  filasPorSugerir,
} from "./carga-masiva.utils/sugerencia-fila";

const fila = (extra: Partial<BulkRowItem> = {}): BulkRowItem => ({
  id: "a",
  file: new File([], "scan001.pdf"),
  titulo: "scan001",
  metadatos: {},
  delArchivo: {},
  status: "pending",
  errorMessage: null,
  createdDocumento: null,
  ...extra,
});
const col = (extra: Partial<BulkColumnDef> = {}): BulkColumnDef => ({
  key: "elaboro",
  label: "Elaboró",
  kind: "text",
  ...extra,
});

describe("sugerencias de la IA en carga masiva", () => {
  test("gana al archivo, pero no a la carpeta ni a lo editado", () => {
    const row = aplicarSugerenciaAFila(
      fila({ delArchivo: { elaboro: "Office" } }),
      { elaboro: "Ana" },
    );
    expect(getCellDisplayValue(row, col())).toBe("Ana");
    expect(
      getCellDisplayValue(row, col({ carpeta: { elaboro: "Unidad" } })),
    ).toBe("Unidad");
    const borrada = applyCellValueToRow(row, col(), "");
    expect(getCellDisplayValue(borrada, col())).toBe("");
  });

  test("cambia el título automático y respeta el escrito", () => {
    const valores = { titulo: "Informe" };
    expect(aplicarSugerenciaAFila(fila(), valores).titulo).toBe("Informe");
    expect(
      aplicarSugerenciaAFila(
        fila({ titulo: "Doc1", delArchivo: { titulo: "Doc1" } }),
        valores,
      ).titulo,
    ).toBe("Informe");
    expect(
      aplicarSugerenciaAFila(fila({ titulo: "Mío" }), valores).titulo,
    ).toBe("Mío");
  });

  test("no toca lo ya registrado", () => {
    const row = fila({ status: "success" });
    expect(aplicarSugerenciaAFila(row, { titulo: "X" })).toBe(row);
  });

  test("sin marcas lee lo pendiente; marcada, se puede repetir", () => {
    const rows = [
      fila({ id: "nueva" }),
      fila({ id: "leida", deIa: {} }),
      fila({ id: "lista", status: "success" }),
    ];
    const ids = (marcadas: string[]) =>
      filasPorSugerir(rows, new Set(marcadas)).map((r) => r.id);
    expect(ids([])).toEqual(["nueva"]);
    expect(ids(["leida", "lista"])).toEqual(["leida"]);
  });

  test("al cambiar de carpeta se vuelve a leer; lo ilegible no insiste", () => {
    const leida = aplicarSugerenciaAFila(fila(), { elaboro: "Ana" }, "c1");
    const ilegible = aplicarSugerenciaAFila(fila(), null, "c1");
    expect(ilegible.ilegible).toBe(true);
    const pendientes = (folderId: string) =>
      filasPorSugerir([leida, ilegible], new Set(), folderId).length;
    expect(pendientes("c1")).toBe(0);
    expect(pendientes("c2")).toBe(2);
  });
});
