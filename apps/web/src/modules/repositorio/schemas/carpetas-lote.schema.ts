import { z } from "zod";
import { repoFolderSchema } from "./nodos.schema";

export const MAX_CARPETAS_LOTE = 100;

export interface CarpetaLoteNodo {
  name: string;
  children: CarpetaLoteNodo[];
}

export interface CarpetasLoteParseado {
  nodos: CarpetaLoteNodo[];
  total: number;
  errores: string[];
}

/**
 * Convierte una lista (una carpeta por línea) en un árbol. La sangría indica
 * que la carpeta va dentro de la línea anterior con menos sangría.
 */
export function parseCarpetasLote(texto: string): CarpetasLoteParseado {
  const nodos: CarpetaLoteNodo[] = [];
  const errores: string[] = [];
  const pila: { sangria: number; nodo: CarpetaLoteNodo }[] = [];
  let total = 0;

  texto.split("\n").forEach((linea, indice) => {
    if (!linea.trim()) return;
    const sangria = /^\s*/.exec(linea)![0].replaceAll("\t", "  ").length;

    while (pila.length && pila[pila.length - 1].sangria >= sangria) pila.pop();
    const hermanos = pila.length ? pila[pila.length - 1].nodo.children : nodos;

    const validacion = repoFolderSchema.shape.name.safeParse(linea);
    if (!validacion.success) {
      errores.push(
        `Línea ${indice + 1}: ${validacion.error.issues[0].message}`,
      );
    }

    const name = linea.trim();
    // Alfresco no distingue mayúsculas en nombres: las repetidas se unen.
    let nodo = hermanos.find((h) => h.name.toLowerCase() === name.toLowerCase());
    if (!nodo) {
      nodo = { name, children: [] };
      hermanos.push(nodo);
      total += 1;
    }
    pila.push({ sangria, nodo });
  });

  return { nodos, total, errores };
}

export const carpetasLoteSchema = z.object({
  lista: z.string().superRefine((texto, ctx) => {
    const { total, errores } = parseCarpetasLote(texto);
    let message: string | undefined = errores[0];
    if (total === 0) message = "Escriba al menos una carpeta.";
    else if (total > MAX_CARPETAS_LOTE)
      message = `Máximo ${MAX_CARPETAS_LOTE} carpetas por vez.`;
    if (message) ctx.addIssue({ code: "custom", message });
  }),
});

export type CarpetasLoteFormValues = z.infer<typeof carpetasLoteSchema>;
