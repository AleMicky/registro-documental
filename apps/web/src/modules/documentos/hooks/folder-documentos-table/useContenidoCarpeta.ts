import { useMemo, useState } from "react";
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useFichaFilter } from "@/modules/documentos/hooks/folder-documentos-table/useFichaFilter";
import { useEstadosDocumento } from "@/modules/documentos/hooks/useEstadosDocumento";
import type {
  FolderDocumentItem,
  SubcarpetaItem,
} from "@/modules/documentos/types";
import {
  ordenarArchivos,
  valoresPresentes,
} from "@/modules/documentos/utils/contenido-carpeta.utils";
import { normalizeLookup } from "@/modules/documentos/utils/carga-masiva.utils/normalizeLookup";
import { FILTRO_TODOS } from "@/modules/documentos/utils/documentos-filtros.utils";
import { useDocumentosNavStore } from "@/store";

/** Búsqueda, filtros y orden de lo que contiene la carpeta abierta. */
export function useContenidoCarpeta(
  subfolders: SubcarpetaItem[],
  items: FolderDocumentItem[],
) {
  const [query, setQuery] = useState("");
  const [estadoElegido, setEstado] = useState(FILTRO_TODOS);
  const [tipoElegido, setTipo] = useState(FILTRO_TODOS);
  const layout = useDocumentosNavStore((state) => state.layout);
  const orden = useDocumentosNavStore((state) => state.ordenArchivos);
  const { etiqueta } = useEstadosDocumento();
  const tipos = useTiposDocumentalesQuery(true).data;
  const q = normalizeLookup(query);

  const estados = useMemo(
    () =>
      valoresPresentes(items, "estado").map((value) => ({
        value,
        label: etiqueta(value),
      })),
    [etiqueta, items],
  );
  const tiposPresentes = useMemo(
    () =>
      valoresPresentes(items, "tipoDocumental").map((value) => ({
        value,
        label: tipos?.find((tipo) => tipo.codigo === value)?.nombre ?? value,
      })),
    [items, tipos],
  );
  // Si el valor elegido ya no está en la carpeta, deja de filtrar.
  const vigente = (valor: string, opciones: { value: string }[]) =>
    opciones.length > 1 && opciones.some((o) => o.value === valor)
      ? valor
      : FILTRO_TODOS;
  const estado = vigente(estadoElegido, estados);
  const tipo = vigente(tipoElegido, tiposPresentes);

  const folders = useMemo(
    () =>
      subfolders.filter((f) =>
        [f.folderName, f.description].some(
          (v) => v && normalizeLookup(v).includes(q),
        ),
      ),
    [subfolders, q],
  );
  const matches = useMemo(
    () =>
      items.filter(
        ({ documento, nombreArchivo }) =>
          (estado === FILTRO_TODOS || documento?.estado === estado) &&
          (tipo === FILTRO_TODOS || documento?.tipoDocumental === tipo) &&
          [nombreArchivo, documento?.titulo, documento?.codigo].some(
            (value) => value && normalizeLookup(value).includes(q),
          ),
      ),
    [estado, items, q, tipo],
  );
  const ficha = useFichaFilter(matches);
  const files = useMemo(
    () =>
      // En lista el orden lo ponen las cabeceras de la tabla.
      layout === "grid"
        ? ordenarArchivos(ficha.filteredItems, orden, etiqueta)
        : ficha.filteredItems,
    [etiqueta, ficha.filteredItems, layout, orden],
  );

  return {
    query,
    setQuery,
    layout,
    selects: [
      {
        key: "tipo",
        label: "Tipo documental",
        todos: "Todos los tipos",
        value: tipo,
        options: tiposPresentes,
        onChange: setTipo,
      },
      {
        key: "estado",
        label: "Estado",
        todos: "Todos los estados",
        value: estado,
        options: estados,
        onChange: setEstado,
      },
    ].filter((select) => select.options.length > 1),
    folders,
    files,
    ficha,
    filtrando: Boolean(q) || estado !== FILTRO_TODOS || tipo !== FILTRO_TODOS,
    limpiar: () => {
      setQuery("");
      setEstado(FILTRO_TODOS);
      setTipo(FILTRO_TODOS);
    },
  };
}

export type ContenidoCarpetaState = ReturnType<typeof useContenidoCarpeta>;
