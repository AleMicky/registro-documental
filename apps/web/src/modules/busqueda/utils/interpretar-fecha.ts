import { escribirRangoFechas } from "@/modules/documentos/utils/rango-fechas";
import type { Palabra } from "./palabras";

const MESES =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
const ANIO = /^(19|20)\d{2}$/;

interface Periodo {
  desde: string;
  hasta: string;
  /** Posición siguiente a la última palabra usada. */
  fin: number;
}

const dos = (n: number) => String(n).padStart(2, "0");

function mesCompleto(anio: number, mes: number, fin: number): Periodo {
  const ultimo = new Date(anio, mes, 0).getDate();
  const base = `${anio}-${dos(mes)}`;
  return { desde: `${base}-01`, hasta: `${base}-${dos(ultimo)}`, fin };
}

const anioCompleto = (anio: number, fin: number): Periodo => ({
  desde: `${anio}-01-01`,
  hasta: `${anio}-12-31`,
  fin,
});

function dia(anio: number, mes: number, d: number, fin: number) {
  const fecha = new Date(anio, mes - 1, d);
  // 31/02 se convertiría en marzo sin avisar.
  if (fecha.getMonth() !== mes - 1 || fecha.getDate() !== d) return null;
  const texto = `${anio}-${dos(mes)}-${dos(d)}`;
  return { desde: texto, hasta: texto, fin };
}

/** Año, mes con año, día o periodo relativo que empieza en `i`. */
function periodoEn(p: string[], i: number, hoy: Date): Periodo | null {
  const palabra = p[i] ?? "";
  if (ANIO.test(palabra)) return anioCompleto(Number(palabra), i + 1);

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(palabra);
  if (iso) return dia(+iso[1], +iso[2], +iso[3], i + 1);
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(palabra);
  if (local) return dia(+local[3], +local[2], +local[1], i + 1);

  const mes = MESES.indexOf(palabra === "setiembre" ? "septiembre" : palabra);
  if (mes >= 0) {
    // Sin año, "marzo" puede ser parte del texto buscado.
    const j = /^del?$/.test(p[i + 1] ?? "") ? i + 2 : i + 1;
    return ANIO.test(p[j] ?? "") ? mesCompleto(+p[j], mes + 1, j + 1) : null;
  }

  const [anio, mesActual] = [hoy.getFullYear(), hoy.getMonth() + 1];
  switch (`${palabra} ${p[i + 1] ?? ""}`) {
    case "este ano":
      return anioCompleto(anio, i + 2);
    case "ano pasado":
      return anioCompleto(anio - 1, i + 2);
    case "este mes":
      return mesCompleto(anio, mesActual, i + 2);
    case "mes pasado":
      return mesActual === 1
        ? mesCompleto(anio - 1, 12, i + 2)
        : mesCompleto(anio, mesActual - 1, i + 2);
    default:
      return null;
  }
}

/** Primera fecha o rango del texto, con las palabras que ocupa. */
export function interpretarFecha(
  palabras: Palabra[],
  hoy = new Date(),
): { valor: string; inicio: number; fin: number } | null {
  const p = palabras.map((x) => x.normal);

  for (let i = 0; i < p.length; i++) {
    const anios = /^((?:19|20)\d{2})-((?:19|20)\d{2})$/.exec(p[i]);
    if (anios && anios[1] <= anios[2]) {
      const valor = `${anios[1]}-01-01..${anios[2]}-12-31`;
      return { valor, inicio: i, fin: i + 1 };
    }

    const inicial = periodoEn(p, i, hoy);
    if (!inicial) continue;
    // "desde el 2024": el artículo queda entre el conector y la fecha.
    let previa = i - 1;
    if (/^(el|la)$/.test(p[previa] ?? "")) previa--;
    const conector = /^(desde|hasta|entre)$/.exec(p[previa] ?? "")?.[1];
    const inicio = conector ? previa : i;
    if (conector === "hasta") {
      const valor = escribirRangoFechas("", inicial.hasta);
      return { valor, inicio, fin: inicial.fin };
    }

    const une = conector === "entre" ? /^(y|a|al)$/ : /^(hasta|a|al)$/;
    if (une.test(p[inicial.fin] ?? "")) {
      const j = inicial.fin + (p[inicial.fin + 1] === "el" ? 2 : 1);
      const final = periodoEn(p, j, hoy);
      if (final && inicial.desde <= final.hasta) {
        const valor = escribirRangoFechas(inicial.desde, final.hasta);
        return { valor, inicio, fin: final.fin };
      }
    }
    const hasta = conector === "desde" ? "" : inicial.hasta;
    const valor = escribirRangoFechas(inicial.desde, hasta);
    return { valor, inicio, fin: inicial.fin };
  }
  return null;
}
