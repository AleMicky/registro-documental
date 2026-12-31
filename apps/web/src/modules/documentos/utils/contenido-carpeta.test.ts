import { describe, expect, test } from "bun:test";
import type { FolderDocumentItem } from "@/modules/documentos/types";
import { ordenarArchivos, valoresPresentes } from "./contenido-carpeta.utils";

const archivo = (
  nombreArchivo: string,
  tamanoBytes: number,
  modifiedAt: string | null,
  documento: { estado: string; tipoDocumental: string | null } | null = null,
) =>
  ({
    nombreArchivo,
    tamanoBytes,
    modifiedAt,
    documento: documento && { ...documento, titulo: nombreArchivo },
  }) as FolderDocumentItem;

const items = [
  archivo("Acta 10", 5, "2026-01-03", { estado: "B", tipoDocumental: "ACTA" }),
  archivo("acta 2", 30, null),
  archivo("Plano", 1, "2026-01-01", { estado: "A", tipoDocumental: null }),
];
const nombres = (campo: "nombre" | "fecha" | "tamano" | "estado", desc = false) =>
  ordenarArchivos(items, { campo, desc }, (codigo) =>
    codigo === "A" ? "Vigente" : "Borrador",
  ).map((item) => item.nombreArchivo);

describe("contenido de una carpeta", () => {
  test("ordena los números del nombre como números", () => {
    expect(nombres("nombre")).toEqual(["acta 2", "Acta 10", "Plano"]);
    expect(nombres("nombre", true)).toEqual(["Plano", "Acta 10", "acta 2"]);
  });

  test("ordena por tamaño", () => {
    expect(nombres("tamano", true)).toEqual(["acta 2", "Acta 10", "Plano"]);
  });

  test("sin fecha o sin ficha va al final en ambos sentidos", () => {
    expect(nombres("fecha")).toEqual(["Plano", "Acta 10", "acta 2"]);
    expect(nombres("fecha", true)).toEqual(["Acta 10", "Plano", "acta 2"]);
    expect(nombres("estado")).toEqual(["Acta 10", "Plano", "acta 2"]);
    expect(nombres("estado", true)).toEqual(["Plano", "Acta 10", "acta 2"]);
  });

  test("solo ofrece los valores que hay en la carpeta", () => {
    expect(valoresPresentes(items, "estado")).toEqual(["A", "B"]);
    expect(valoresPresentes(items, "tipoDocumental")).toEqual(["ACTA"]);
  });
});
