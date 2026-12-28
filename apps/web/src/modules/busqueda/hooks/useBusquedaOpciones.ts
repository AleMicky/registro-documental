import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { useOpcionesDeTodosLosSitios } from "@/modules/catalogos/hooks/useCampoOpciones";
import { useEstadosDocumento } from "@/modules/documentos/hooks/useEstadosDocumento";
import { useNivelesDocumento } from "@/modules/documentos/hooks/useNivelesDocumento";
import { useExpedientesSelectorQuery } from "@/modules/expedientes";

/** Opciones de los filtros, todas desde catálogos. */
export function useBusquedaOpciones() {
  const tipos = useTiposDocumentalesQuery(true).data ?? [];
  const expedientes = useExpedientesSelectorQuery().data?.data ?? [];
  const especialidades = useOpcionesDeTodosLosSitios("especialidadCodigo");
  const etapas = useOpcionesDeTodosLosSitios("etapaCodigo");
  const { opciones: estados } = useEstadosDocumento();
  const { opciones: niveles } = useNivelesDocumento();

  return {
    tipos: tipos.map((t) => ({ value: t.codigo, label: t.nombre })),
    expedientes: expedientes.map((e) => ({
      value: e.id,
      label: `${e.codigo} — ${e.titulo}`,
    })),
    especialidades: especialidades.map((o) => ({
      value: o.codigo,
      label: `${o.codigo} — ${o.valor}`,
    })),
    etapas: etapas.map((o) => ({
      value: o.codigo,
      label: `${o.codigo} — ${o.valor}`,
    })),
    estados,
    niveles,
  };
}

export type BusquedaOpciones = ReturnType<typeof useBusquedaOpciones>;
