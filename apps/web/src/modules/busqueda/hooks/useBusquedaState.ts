import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import {
  type BuscarDocumentosFormValues,
  buscarDocumentosSchema,
  useBuscarDocumentosQuery,
} from "@/modules/documentos";
import {
  type ActiveFilterChip,
  buildActiveFilterChips,
} from "../constants/busqueda-chips";
import {
  readBusquedaValues,
  readPaginacion,
  writeBusquedaSearch,
} from "../constants/busqueda-url";
import {
  buildBusquedaParams,
  DEFAULT_BUSQUEDA_FORM_VALUES,
} from "../constants/busqueda.constants";
import { useBusquedaOpciones } from "./useBusquedaOpciones";

/**
 * La URL es la fuente de la búsqueda aplicada: sobrevive a recargar, al botón
 * atrás y se puede compartir. El formulario guarda lo que aún no se envió.
 */
export function useBusquedaState() {
  const [search, setSearch] = useSearchParams();
  const hasSearched = search.has("page");
  const applied = useMemo(() => readBusquedaValues(search), [search]);
  const paginacion = readPaginacion(search);
  const opciones = useBusquedaOpciones();

  const form = useForm<BuscarDocumentosFormValues>({
    resolver: zodResolver(buscarDocumentosSchema),
    defaultValues: DEFAULT_BUSQUEDA_FORM_VALUES,
    values: applied,
  });

  const searchQuery = useBuscarDocumentosQuery(
    { ...buildBusquedaParams(applied), ...paginacion },
    hasSearched,
  );

  const etiqueta = (lista: { value: string; label: string }[]) => {
    return (valor: string) =>
      lista.find((o) => o.value === valor)?.label ?? valor;
  };
  const chips = buildActiveFilterChips(applied, DEFAULT_BUSQUEDA_FORM_VALUES, {
    tipoDocumental: etiqueta(opciones.tipos),
    especialidadCodigo: etiqueta(opciones.especialidades),
    etapaCodigo: etiqueta(opciones.etapas),
    confidencialidad: etiqueta(opciones.niveles),
    estado: etiqueta(opciones.estados),
    expedienteId: etiqueta(opciones.expedientes),
  });

  const apply = (values: BuscarDocumentosFormValues) => {
    const next = writeBusquedaSearch(values, { ...paginacion, page: 1 });
    // Repetir la misma búsqueda vuelve a consultar sin ensuciar el historial.
    if (next.toString() === search.toString()) void searchQuery.refetch();
    else setSearch(next);
  };

  return {
    form,
    opciones,
    chips,
    searchQuery,
    hasSearched,
    returnTo: `/buscar?${search.toString()}`,
    submit: apply,
    reset: () => {
      form.reset(DEFAULT_BUSQUEDA_FORM_VALUES);
      setSearch({});
    },
    removeChip: ({ key }: ActiveFilterChip) =>
      apply({ ...applied, [key]: DEFAULT_BUSQUEDA_FORM_VALUES[key] }),
    setPage: (page: number) =>
      setSearch(writeBusquedaSearch(applied, { ...paginacion, page })),
    setLimit: (limit: number) =>
      setSearch(writeBusquedaSearch(applied, { page: 1, limit })),
  };
}
