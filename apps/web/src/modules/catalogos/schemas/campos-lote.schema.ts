import { z } from "zod";
import {
  admiteOpciones,
  parsearOpciones,
} from "../components/campos-lote/camposLote.shared";
import { claveDesdeEtiqueta } from "../components/campo-metadato-form-dialog/campoDatosBase";

export const MAX_CAMPOS_LOTE = 100;

const filaSchema = z.object({
  etiqueta: z.string().trim().max(120, "Máximo 120 caracteres"),
  tipoControl: z.enum([
    "TEXTO",
    "TEXTAREA",
    "NUMERO",
    "FECHA",
    "BOOLEANO",
    "SELECCION",
    "SELECCION_MULTIPLE",
    "LISTA",
  ]),
  grupo: z.string().trim().max(40),
  obligatorio: z.boolean(),
  opciones: z.string(),
});

function errorOpciones(texto: string): string | null {
  const opciones = parsearOpciones(texto);
  if (opciones.length > 500) return "Máximo 500 opciones";
  const codigos = new Set<string>();
  for (const { codigo, valor } of opciones) {
    if (!valor) return `Falta el nombre de la opción "${codigo}"`;
    if (codigo.length > 60) return `Código muy largo: "${codigo}"`;
    if (valor.length > 160) return "Cada opción admite hasta 160 caracteres";
    if (codigos.has(codigo)) return `Opción repetida: "${codigo}"`;
    codigos.add(codigo);
  }
  return null;
}

/** Las filas sin nombre se ignoran al crear. */
export const camposLoteSchema = z.object({
  filas: z.array(filaSchema).superRefine((filas, ctx) => {
    const vistas = new Set<string>();
    filas.forEach((fila, i) => {
      if (!fila.etiqueta) return;
      const enOpciones =
        admiteOpciones(fila.tipoControl) && errorOpciones(fila.opciones);
      if (enOpciones) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [i, "opciones"],
          message: enOpciones,
        });
      }
      const clave = claveDesdeEtiqueta(fila.etiqueta);
      const error =
        clave.length < 2
          ? "Use al menos 2 letras"
          : vistas.has(clave)
            ? "Nombre repetido"
            : null;
      vistas.add(clave);
      if (error) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [i, "etiqueta"],
          message: error,
        });
      }
    });
    const llenas = filas.filter((f) => f.etiqueta).length;
    if (llenas === 0 || llenas > MAX_CAMPOS_LOTE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: llenas
          ? `Máximo ${MAX_CAMPOS_LOTE} campos por vez`
          : "Escriba al menos un nombre",
      });
    }
  }),
});

export type CamposLoteFormValues = z.infer<typeof camposLoteSchema>;
export type CampoLoteFila = CamposLoteFormValues["filas"][number];
