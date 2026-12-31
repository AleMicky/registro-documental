import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useSearchParams } from "react-router-dom";
import { formatDate } from "@/lib/format";
import { useAuthStore, useBusquedasRecientesStore } from "@/store";
import {
  type BuscarDocumentosFormValues,
  buscarDocumentosSchema,
  type OrdenBusqueda,
  useBuscarDocumentosQuery,
  useFragmentosBusquedaQuery,
} from "@/modules/documentos";
import { leerRangoFechas } from "@/modules/documentos/utils/rango-fechas";
import {
  type ActiveFilterChip,
  buildActiveFilterChips,
} from "../constants/busqueda-chips";
import {
  readBusquedaValues,
  readVista,
  type VistaBusqueda,
  writeBusquedaSearch,
} from "../constants/busqueda-url";
import {
  buildBusquedaParams,
  DEFAULT_BUSQUEDA_FORM_VALUES,
} from "../constants/busqueda.constants";
import { useBusquedaOpciones } from "./useBusquedaOpciones";
import { useInterpretarBusqueda } from "./useInterpretarBusqueda";

/** Con hora local: "AAAA-MM-DD" a secas es UTC y mostraría el día anterior. */
const fechaLocal = (fecha: string) => formatDate(`${fecha}T00:00:00`);

/** Lo que se envió antes de convertirlo en filtros; va con el historial. */
interface EstadoBusqueda {
  escrito?: BuscarDocumentosFormValues;
}

/**
 * La URL es la fuente de la búsqueda aplicada: sobrevive a recargar, al botón
 * atrás y se puede compartir. El formulario guarda lo que aún no se envió.
 */
export function useBusquedaState() {
  const [search, setSearch] = useSearchParams();
  const hasSearched = search.has("page");
  const applied = useMemo(() => readBusquedaValues(search), [search]);
  const vista = readVista(search);
  const opciones = useBusquedaOpciones(applied);
  const interpretar = useInterpretarBusqueda(opciones);
  const state = useLocation().state as EstadoBusqueda | null;
  const escrito = state?.escrito;

  const form = useForm<BuscarDocumentosFormValues>({
    resolver: zodResolver(buscarDocumentosSchema),
    defaultValues: DEFAULT_BUSQUEDA_FORM_VALUES,
    values: applied,
  });

  const searchQuery = useBuscarDocumentosQuery(
    { ...buildBusquedaParams(applied), ...vista },
    hasSearched,
  );

  const data = searchQuery.data;
  const nodos = useMemo(
    () =>
      (data?.items ?? [])
        .filter((i) => i.source === "fulltext")
        .map((i) => i.alfrescoNodeId),
    [data],
  );
  const fragmentos = useFragmentosBusquedaQuery(data?.query ?? "", nodos).data;

  const username = useAuthStore((s) => s.user?.username) ?? "";
  const recientes = useBusquedasRecientesStore((s) => s.porUsuario[username]);
  const recordar = useBusquedasRecientesStore((s) => s.recordar);
  const olvidar = useBusquedasRecientesStore((s) => s.olvidar);

  const chips = buildActiveFilterChips(applied, (clave, valor) => {
    const filtro = opciones.metadatos.find((m) => m.clave === clave);
    const rango = leerRangoFechas(valor);
    return {
      label: filtro?.label ?? clave,
      value: rango
        ? [
            rango.desde && `desde ${fechaLocal(rango.desde)}`,
            rango.hasta && `hasta ${fechaLocal(rango.hasta)}`,
          ]
            .filter(Boolean)
            .join(" ")
        : (filtro?.options?.find((o) => o.value === valor)?.label ?? valor),
    };
  }, (id) => opciones.sitios.find((s) => s.value === id)?.label ?? id);

  const apply = (
    values: BuscarDocumentosFormValues,
    nuevoEstado: EstadoBusqueda | null = null,
  ) => {
    const next = writeBusquedaSearch(values, { ...vista, page: 1 });
    // Repetir la misma búsqueda vuelve a consultar sin ensuciar el historial.
    if (next.toString() === search.toString()) {
      form.reset(applied);
      void searchQuery.refetch();
    } else setSearch(next, { state: nuevoEstado });
  };

  const submit = (values: BuscarDocumentosFormValues) => {
    const texto = values.q.trim();
    if (username && texto && texto !== applied.q) recordar(username, texto);
    // El texto ya aplicado no se relee al cambiar otro filtro.
    const leido = values.q !== applied.q ? interpretar(values) : null;
    if (leido) apply(leido, { escrito: values });
    else apply(values);
  };

  const cambiarVista = (cambio: Partial<VistaBusqueda>) =>
    setSearch(writeBusquedaSearch(applied, { ...vista, ...cambio }), { state });

  return {
    form,
    opciones,
    chips,
    searchQuery,
    hasSearched,
    conTexto: Boolean(applied.q.trim()),
    returnTo: `/buscar?${search.toString()}`,
    submit,
    fragmentos,
    recientes: recientes ?? [],
    olvidarRecientes: () => olvidar(username),
    buscarTexto: (q: string) =>
      submit({ ...DEFAULT_BUSQUEDA_FORM_VALUES, q }),
    elegirTipo: (codigo: string) =>
      submit({
        ...DEFAULT_BUSQUEDA_FORM_VALUES,
        metadatos: { tipoDocumental: [codigo] },
      }),
    textoEntendido: escrito?.q,
    buscarTalCual: () => escrito && apply(escrito),
    reset: () => {
      form.reset(DEFAULT_BUSQUEDA_FORM_VALUES);
      setSearch({});
    },
    removeChip: ({ sinFiltro }: ActiveFilterChip) => apply(sinFiltro),
    orden: vista.orden,
    setPage: (page: number) => cambiarVista({ page }),
    setLimit: (limit: number) => cambiarVista({ page: 1, limit }),
    setOrden: (orden: OrdenBusqueda) => cambiarVista({ page: 1, orden }),
  };
}
