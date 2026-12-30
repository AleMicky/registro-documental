import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/lib/api";
import type { CarpetaLoteNodo } from "../schemas/carpetas-lote.schema";
import {
  createRepoFolder,
  listAllRepoNodeChildren,
} from "../services/nodos.service";

export interface CarpetasLoteResultado {
  creadas: number;
  existentes: number;
  errores: string[];
}

/**
 * Crea las carpetas en orden (padre antes que hijas). Las que ya existen se
 * reutilizan, así que reintentar tras un error no duplica nada.
 */
async function crearNivel(
  parentId: string,
  nodos: CarpetaLoteNodo[],
  ruta: string,
  resultado: CarpetasLoteResultado,
) {
  const { items } = await listAllRepoNodeChildren(parentId, {
    onlyFolders: true,
  });
  const existentes = new Map(items.map((i) => [i.name.toLowerCase(), i.id]));

  for (const nodo of nodos) {
    const rutaNodo = `${ruta}${nodo.name}`;
    try {
      let id = existentes.get(nodo.name.toLowerCase());
      if (id) {
        resultado.existentes += 1;
      } else {
        const creada = await createRepoFolder({
          parentId,
          name: nodo.name,
          description: nodo.description,
        });
        id = creada.id;
        resultado.creadas += 1;
      }
      if (nodo.children.length) {
        await crearNivel(id, nodo.children, `${rutaNodo}/`, resultado);
      }
    } catch (err) {
      resultado.errores.push(`${rutaNodo}: ${getApiErrorMessage(err)}`);
    }
  }
}

export function useCrearCarpetasLoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      parentId,
      nodos,
    }: {
      parentId: string;
      nodos: CarpetaLoteNodo[];
    }) => {
      const resultado: CarpetasLoteResultado = {
        creadas: 0,
        existentes: 0,
        errores: [],
      };
      await crearNivel(parentId, nodos, "", resultado);
      return resultado;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ["repositorio", "children"],
      });
      void queryClient.invalidateQueries({ queryKey: ["alfresco"] });
    },
  });
}
