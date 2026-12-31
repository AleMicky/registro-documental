import { describe, expect, test } from "bun:test";
import {
  escribirFiltros,
  escribirOrden,
  hayFiltrosActivos,
  leerFiltros,
  leerOrden,
  SIN_FILTROS,
} from "./documentos-filtros.utils";

const url = (qs: string) => new URLSearchParams(qs);

describe("filtros de Documentos en la URL", () => {
  test("sin parámetros usa los valores por defecto", () => {
    expect(leerFiltros(url(""))).toEqual({
      ...SIN_FILTROS,
      orden: "",
    });
    expect(hayFiltrosActivos(leerFiltros(url("pagina=3")))).toBe(false);
  });

  test("ignora páginas inválidas", () => {
    for (const pagina of ["0", "-2", "1.5", "abc"]) {
      expect(leerFiltros(url(`pagina=${pagina}`)).page).toBe(1);
    }
  });

  test("cambiar un filtro vuelve a la página 1 y conserva lo demás", () => {
    const next = escribirFiltros(url("view=todos&q=acta&pagina=4"), {
      estado: "X",
    });
    expect(next.toString()).toBe("view=todos&q=acta&estado=X");
  });

  test("cambiar de página conserva los filtros", () => {
    const next = escribirFiltros(url("q=acta"), { page: 2 });
    expect(leerFiltros(next)).toEqual({
      ...SIN_FILTROS,
      search: "acta",
      page: 2,
      orden: "",
    });
  });

  test("ordenar vuelve a la página 1 y limpiar conserva el orden", () => {
    const next = escribirFiltros(url("q=a&pagina=3"), { orden: "-titulo" });
    expect(next.toString()).toBe("q=a&orden=-titulo");
    expect(escribirFiltros(next, SIN_FILTROS).toString()).toBe("orden=-titulo");
  });

  test("el orden va y vuelve de la URL e ignora columnas desconocidas", () => {
    for (const orden of ["titulo", "-createdAt"]) {
      expect(escribirOrden(leerOrden(orden)!)).toBe(orden);
    }
    expect(leerFiltros(url("orden=-codigo")).orden).toBe("");
    expect(escribirOrden(undefined)).toBe("");
  });

  test("limpiar solo quita los filtros", () => {
    const next = escribirFiltros(
      url("view=todos&carpeta=f1&q=a&tipo=T&estado=E&expedienteId=1&pagina=2"),
      SIN_FILTROS,
    );
    expect(next.toString()).toBe("view=todos&carpeta=f1");
  });
});
