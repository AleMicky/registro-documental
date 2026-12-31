import { describe, expect, test } from "bun:test";
import { leerUbicacion } from "./ubicacion-documento";

describe("ubicación de un documento", () => {
  test("separa el sitio y las carpetas, sin el archivo", () => {
    expect(
      leerUbicacion("/Company Home/Sites/obra/documentLibrary/Contratos/2026/a.pdf"),
    ).toEqual({ siteId: "obra", carpetas: ["Contratos", "2026"] });
  });

  test("en la raíz de la biblioteca no hay carpetas", () => {
    expect(
      leerUbicacion("/Company Home/Sites/obra/documentLibrary/a.pdf"),
    ).toEqual({ siteId: "obra", carpetas: [] });
  });

  test("fuera de los sitios no hay ubicación", () => {
    expect(leerUbicacion("/Company Home/Documentos/a.pdf")).toBeNull();
    expect(leerUbicacion(null)).toBeNull();
  });
});
