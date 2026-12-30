import { Fragment } from "react";
import type { UseFormReturn } from "react-hook-form";
import { agruparPorSeccion } from "@/modules/catalogos";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { BusquedaOpciones } from "../hooks/useBusquedaOpciones";
import { FiltroExtension } from "./FiltroExtension";
import { FiltroMetadatoField } from "./FiltroMetadatoField";

interface BusquedaFiltrosProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  opciones: BusquedaOpciones;
}

/** Los mismos metadatos y secciones que pide el formulario del documento. */
export function BusquedaFiltros({ form, opciones }: BusquedaFiltrosProps) {
  const { control } = form;
  const metadatos = opciones.metadatos.filter((m) => m.enFormulario);

  return (
    <div
      id="busqueda-filtros"
      className="grid items-start gap-2.5 border-t border-border/60 pt-2.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <FiltroExtension control={control} options={opciones.extensiones} />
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
            />
          ))}
        </Fragment>
      ))}
    </div>
  );
}
