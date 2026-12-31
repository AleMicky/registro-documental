import { Fragment } from "react";
import type { UseFormReturn } from "react-hook-form";
import { agruparPorSeccion } from "@/modules/catalogos";
import type { BuscarDocumentosFormValues } from "@/modules/documentos";
import type { BusquedaOpciones } from "../hooks/useBusquedaOpciones";
import { FiltroExtension } from "./FiltroExtension";
import { FiltroMetadatoField } from "./FiltroMetadatoField";
import { FiltroSitio } from "./FiltroSitio";

interface BusquedaFiltrosProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  opciones: BusquedaOpciones;
  /** Aplica la búsqueda con lo elegido. */
  onElegir: () => void;
}

/** La caja principal ya busca en ellos: aquí serían un segundo buscador. */
const TIPOS_DE_TEXTO = ["TEXTO", "TEXTAREA"];

/** Con pocos filtros los encabezados ocupan más que los propios campos. */
const MINIMO_CON_SECCIONES = 9;

/** Metadatos del formulario del documento que se eligen, por secciones. */
export function BusquedaFiltros({
  form,
  opciones,
  onElegir,
}: BusquedaFiltrosProps) {
  const { control } = form;
  const metadatos = opciones.metadatos.filter(
    (m) => m.enFormulario && !TIPOS_DE_TEXTO.includes(m.tipoControl),
  );
  const { conteos } = opciones;
  const conSecciones = metadatos.length >= MINIMO_CON_SECCIONES;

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
        <FiltroSitio
          control={control}
          options={opciones.sitios}
          conteo={conteos?.sitio}
          onElegir={cambiarSitio}
        />
      )}
      <FiltroExtension
        control={control}
        options={opciones.extensiones}
        conteo={conteos?.extension}
        onElegir={onElegir}
      />
      {agruparPorSeccion(metadatos).map((grupo) => (
        <Fragment key={grupo.value}>
          {conSecciones && grupo.titulo && (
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
