import { expect, test } from "bun:test";
import { carpetasLoteSchema, parseCarpetasLote } from "./carpetas-lote.schema";

test("lee nombre y descripción de cada línea, con subcarpetas", () => {
  const { nodos, total, errores } = parseCarpetasLote(
    "Contratos | Contratos firmados\n  2026 | Gestión 2026 | anexos",
  );
  expect(errores).toEqual([]);
  expect(total).toBe(2);
  expect(nodos).toEqual([
    {
      name: "Contratos",
      description: "Contratos firmados",
      children: [
        { name: "2026", description: "Gestión 2026 | anexos", children: [] },
      ],
    },
  ]);
});

test("rechaza líneas sin descripción o sin nombre", () => {
  for (const lista of ["Contratos", "Contratos | ", " | Contratos firmados"]) {
    expect(carpetasLoteSchema.safeParse({ lista }).success).toBe(false);
  }
});
