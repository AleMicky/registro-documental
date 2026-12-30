import { Fragment } from "react";
import type { UseFormReturn } from "react-hook-form";
import { agruparPorSeccion } from "@/modules/catalogos";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { BusquedaOpciones } from "../hooks/useBusquedaOpciones";
import { FiltroLista } from "./FiltroLista";
import { FiltroMetadatoField } from "./FiltroMetadatoField";

interface BusquedaFiltrosProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  opciones: BusquedaOpciones;
  /** Aplica la búsqueda con lo elegido. */
  onElegir: () => void;
}

/** Los mismos metadatos y secciones que pide el formulario del documento. */
export function BusquedaFiltros({
  form,
  opciones,
  onElegir,
}: BusquedaFiltrosProps) {
  const { control } = form;
  const metadatos = opciones.metadatos.filter((m) => m.enFormulario);
  const { conteos } = opciones;

  const cambiarSitio = (sitio: string) => {
    // Un metadato que el nuevo sitio no usa dejaría la búsqueda en 0.
    const campos = opciones.sitios.find((s) => s.value === sitio)?.campos;
    if (campos) {
      const actuales = Object.entries(form.getValues("metadatos"));
      form.setValue(
        "metadatos",
        Object.fromEntries(actuales.filter(([c]) => campos.includes(c))),
      );
    }
    onElegir();
  };

  return (
    <div
      id="busqueda-filtros"
      className="grid items-start gap-2.5 border-t border-border/60 pt-2.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {opciones.sitios.length > 1 && (
        <FiltroLista
          control={control}
          name="sitio"
          label="Sitio"
          allLabel="Todos mis sitios"
          emptyMessage="No hay sitios disponibles."
          options={opciones.sitios}
          conteo={conteos?.sitio}
          onElegir={cambiarSitio}
        />
      )}
      <FiltroLista
        control={control}
        name="extension"
        label="Extensión del archivo"
        allLabel="Todas"
        emptyMessage="No hay formatos en el catálogo."
        options={opciones.extensiones}
        conteo={conteos?.extension}
        onElegir={onElegir}
      />
      {agruparPorSeccion(metadatos).map((grupo) => (
        <Fragment key={grupo.value}>
          {grupo.titulo && (
            <h3 className="col-span-full min-w-0 border-b border-border/70 pb-1 text-xs font-semibold break-words text-muted-foreground">
              {grupo.titulo}
            </h3>
          )}
          {grupo.items.map((filtro) => (
            <FiltroMetadatoField
              key={filtro.clave}
              control={control}
              filtro={filtro}
              conteo={conteos?.metadatos[filtro.clave]}
              onElegir={onElegir}
            />
          ))}
        </Fragment>
      ))}
    </div>
  );
}
