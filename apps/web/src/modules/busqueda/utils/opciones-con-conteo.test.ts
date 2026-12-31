import { describe, expect, test } from "bun:test";
import { opcionesConConteo } from "./opciones-con-conteo";

const opciones = [
  { value: "ACT", label: "Acta" },
  { value: "INF", label: "Informe" },
];
const valores = (ocultar?: boolean) =>
  opcionesConConteo(opciones, { INF: 3 }, [], ocultar).map((o) => o.value);

describe("opcionesConConteo", () => {
  test("ofrece todas, primero las que tienen documentos", () => {
    expect(valores()).toEqual(["INF", "ACT"]);
  });

  test("solo quita las vacías si se pide", () => {
    expect(valores(true)).toEqual(["INF"]);
  });
});
