/** Un filtro puede traer un valor o varios (los que se eligen de una lista). */
export type ValorFiltro = string | string[] | undefined;

export const comoLista = (valor: ValorFiltro): string[] =>
  (Array.isArray(valor) ? valor : [valor ?? ""]).filter((v) => v.trim());

export const comoTexto = (valor: ValorFiltro): string =>
  comoLista(valor)[0] ?? "";
