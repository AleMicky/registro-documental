import { describe, expect, it } from "bun:test";
import { coincide, resaltar } from "./resaltar";

const marcar = (texto: string, ...terminos: string[]) =>
  resaltar(texto, terminos)
    .map((s) => (s.resaltado ? `[${s.texto}]` : s.texto))
    .join("");

describe("resaltar", () => {
  it.each([
    ["Diseño de TUBERÍA", ["tuberia"], "Diseño de [TUBERÍA]"],
    ["cuentos y documentos", ["cu"], "[cu]entos y do[cu]mentos"],
    ["informe final", ["informe", "forme final"], "[informe final]"],
    ["100% (a.b)", ["a.b"], "100% ([a.b])"],
    ["😀 presa", ["presa"], "😀 [presa]"],
    ["sin nada", ["xyz"], "sin nada"],
  ])("%s", (texto, terminos, esperado) => {
    expect(marcar(texto, ...terminos)).toBe(esperado);
  });

  it("sin términos no coincide nada", () => {
    expect(coincide("texto", [])).toBe(false);
  });
});
