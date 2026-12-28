import { TIPOS_CONTROL_OPTIONS } from "@/modules/catalogos/schemas/campos-documento.schema";
import type { CampoLoteFila } from "@/modules/catalogos/schemas/campos-lote.schema";
import { SIN_SECCION } from "../campo-metadato-form-dialog/campoDatosBase";

/** Los campos de catálogo piden elegir la fuente: se crean de a uno. */
export const TIPOS_LOTE = TIPOS_CONTROL_OPTIONS.filter(
  (t) => t.value !== "SELECT_CATALOGO",
);

export function sugerirTipo(etiqueta: string): CampoLoteFila["tipoControl"] {
  const texto = etiqueta.trim().toLowerCase();
  if (/^fecha\b/.test(texto)) return "FECHA";
  if (/^(monto|importe|cantidad)\b/.test(texto)) return "NUMERO";
  return "TEXTO";
}

export function nuevaFila(
  etiqueta = "",
  grupo: string = SIN_SECCION,
): CampoLoteFila {
  return {
    etiqueta,
    tipoControl: sugerirTipo(etiqueta),
    grupo,
    obligatorio: false,
    opciones: "",
  };
}

/** Un nombre por línea; de una tabla pegada se toma la primera columna. */
export function nombresPegados(texto: string): string[] {
  return texto
    .split(/\r?\n/)
    .map((linea) => linea.split("\t")[0].trim())
    .filter(Boolean);
}

export const admiteOpciones = (tipo: string) => tipo.startsWith("SELECCION");

/** "EL=Eléctrica, Civil": sin "=", el nombre sirve de código. Va en mayúsculas. */
export function parsearOpciones(texto: string) {
  return texto
    .split(/[,;|\n]/)
    .map((parte) => parte.trim())
    .filter(Boolean)
    .map((parte) => {
      const igual = parte.indexOf("=");
      const codigo = igual > 0 ? parte.slice(0, igual).trim() : "";
      const valor = igual > 0 ? parte.slice(igual + 1).trim() : parte;
      return {
        codigo: (codigo || valor.slice(0, 60).trim()).toUpperCase(),
        valor,
      };
    });
}
