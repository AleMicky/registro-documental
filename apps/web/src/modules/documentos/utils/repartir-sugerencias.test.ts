import { describe, expect, test } from "bun:test";
import { repartirSugerencias } from "./repartir-sugerencias";

const campo = (clave: string) => ({ clave, etiqueta: clave, esSistema: true });

function repartir(actuales: Record<string, string>, visibles?: string[]) {
  const { aplicar, conservados } = repartirSugerencias({
    valores: { titulo: "Informe", reviso: ["Ana", "Luis"], firmado: false },
    campos: ["titulo", "reviso", "firmado", "otro"].map(campo),
    visibles: new Set(visibles ?? ["titulo", "reviso", "firmado", "otro"]),
    leer: ({ clave }) => actuales[clave] ?? "",
    esAutomatico: (_, actual) => actual === "scan001",
  });
  return {
    aplicar: aplicar.map((a) => [a.campo.clave, a.valor]),
    conservados: conservados.map((c) => c.campo.clave),
  };
}

describe("repartir sugerencias de la IA", () => {
  test("rellena lo vacío y convierte listas y booleanos a texto", () => {
    expect(repartir({})).toEqual({
      aplicar: [
        ["titulo", "Informe"],
        ["reviso", "Ana, Luis"],
        ["firmado", "false"],
      ],
      conservados: [],
    });
  });

  test("no pisa lo escrito, pero sí lo que puso el sistema", () => {
    const res = repartir({ titulo: "scan001", reviso: "Pedro" });
    expect(res.aplicar.map(([clave]) => clave)).toEqual(["titulo", "firmado"]);
    expect(res.conservados).toEqual(["reviso"]);
  });

  test("ignora campos que el formulario no muestra", () => {
    expect(repartir({}, ["titulo"]).aplicar).toEqual([["titulo", "Informe"]]);
  });
});
