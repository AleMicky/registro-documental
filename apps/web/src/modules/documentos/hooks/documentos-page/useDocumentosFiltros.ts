import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type DocumentosFiltros,
  escribirFiltros,
  leerFiltros,
  SIN_FILTROS,
} from "@/modules/documentos/utils/documentos-filtros.utils";

const SEARCH_DELAY_MS = 300;

/**
 * Filtros de «Todos los registros». Viven en la URL para poder compartirlos y
 * recuperarlos al volver de una ficha; el texto se escribe con retardo.
 */
export function useDocumentosFiltros(isTodosView: boolean) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filtros = useMemo(() => leerFiltros(searchParams), [searchParams]);
  const [searchText, setSearchText] = useState(filtros.search);
  const timerRef = useRef<number | null>(null);

  const cambiarFiltros = useCallback(
    (cambios: Partial<DocumentosFiltros>) =>
      setSearchParams(
        (prev) => {
          const next = escribirFiltros(prev, cambios);
          // Sin `view`, quitar el expediente devolvería a «Mis espacios».
          next.set("view", "todos");
          return next;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  // El retardo debe escribir sobre la URL vigente, no la de cuando se tecleó.
  const cambiarRef = useRef(cambiarFiltros);
  useEffect(() => {
    cambiarRef.current = cambiarFiltros;
  }, [cambiarFiltros]);

  const cancelarBusqueda = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);
  useEffect(() => cancelarBusqueda, [cancelarBusqueda]);

  // La URL cambió desde fuera (menú lateral, atrás): el campo la sigue. Al
  // salir de la vista se descarta lo pendiente, que si no volvería a abrirla.
  useEffect(() => {
    if (!isTodosView) cancelarBusqueda();
    if (timerRef.current !== null) return;
    setSearchText((text) =>
      text.trim() === filtros.search ? text : filtros.search,
    );
  }, [cancelarBusqueda, filtros.search, isTodosView]);

  const setSearch = useCallback(
    (value: string) => {
      setSearchText(value);
      cancelarBusqueda();
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        cambiarRef.current({ search: value.trim() });
      }, SEARCH_DELAY_MS);
    },
    [cancelarBusqueda],
  );

  const limpiarFiltros = useCallback(() => {
    cancelarBusqueda();
    setSearchText("");
    cambiarFiltros(SIN_FILTROS);
  }, [cambiarFiltros, cancelarBusqueda]);

  /** Quita la búsqueda sin esperar el retardo. */
  const limpiarBusqueda = useCallback(() => {
    cancelarBusqueda();
    setSearchText("");
    cambiarFiltros({ search: "" });
  }, [cambiarFiltros, cancelarBusqueda]);

  const setPage = useCallback(
    (page: number) => cambiarFiltros({ page }),
    [cambiarFiltros],
  );

  return {
    filtros,
    searchText,
    setSearch,
    setPage,
    cambiarFiltros,
    limpiarBusqueda,
    limpiarFiltros,
  };
}
