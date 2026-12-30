import type { UseFormReturn } from "react-hook-form";
import {
  type CatCampoDocumentoItem,
  agruparPorSeccion,
} from "@/modules/catalogos";
import { useCampoOpcionesQuery } from "@/modules/catalogos/hooks/useCampoOpciones";
import { useCampoFicha } from "../../hooks/useCampoFicha";
import { useCatalogOptions } from "../../hooks/useCatalogOptions";
import type { DocumentoFichaFormValues } from "../../schemas";
import { camposDelMotor } from "../../utils/campos-motor";
import { focusElementById } from "./documento-form.constants";

interface DocumentoResumenCamposProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  campos: CatCampoDocumentoItem[];
  camposVisibles?: string[];
  siteId?: string;
}

/** Título, descripción y campos del motor, con lo escrito hasta el momento. */
export function DocumentoResumenCampos({
  form,
  campos,
  camposVisibles,
  siteId,
}: DocumentoResumenCamposProps) {
  const visibles = camposDelMotor(campos, camposVisibles);
  const { leer, values } = useCampoFicha(form);
  const opciones = useCampoOpcionesQuery(siteId).data?.opciones ?? [];
  const catalogos = useCatalogOptions(
    visibles.some((c) => c.tipoControl === "SELECT_CATALOGO"),
    siteId,
  );

  const mostrar = (campo: CatCampoDocumentoItem): string => {
    const valor = leer(campo).trim();
    if (campo.clave === "fechaDocumento" && values.fechaNoIdentificada) {
      return "No identificada";
    }
    // El interruptor sin tocar se ve como "No" en el formulario.
    if (campo.tipoControl === "BOOLEANO") {
      return valor.toLowerCase() === "true" ? "Sí" : "No";
    }
    if (!valor) return "";
    if (campo.tipoControl === "FECHA") {
      return valor.slice(0, 10).split("-").reverse().join("/");
    }
    if (campo.tipoControl === "SELECT_CATALOGO") {
      const lista = catalogos[campo.catalogoFuente ?? ""] ?? [];
      return lista.find((o) => o.value === valor)?.label ?? valor;
    }
    if (
      campo.tipoControl === "SELECCION" ||
      campo.tipoControl === "SELECCION_MULTIPLE"
    ) {
      return valor
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
        .map(
          (codigo) =>
            opciones.find((o) => o.campoId === campo.id && o.codigo === codigo)
              ?.valor ?? codigo,
        )
        .join(", ");
    }
    return valor;
  };

  const filas = [
    { clave: "titulo", etiqueta: "Título", valor: values.titulo?.trim() },
    ...(camposVisibles?.includes("descripcion")
      ? [
          {
            clave: "descripcion",
            etiqueta: "Descripción",
            valor: values.descripcion?.trim(),
          },
        ]
      : []),
    // Mismo orden que en el formulario.
    ...agruparPorSeccion(visibles)
      .flatMap((grupo) => grupo.items)
      .map((campo) => ({
        clave: campo.clave,
        etiqueta: campo.etiqueta,
        valor: mostrar(campo),
      })),
  ];

  return (
    <>
      {filas.map(({ clave, etiqueta, valor }) => (
        <div
          key={clave}
          className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2"
        >
          <dt className="min-w-0 text-[11px] break-words text-muted-foreground">
            <button
              type="button"
              className="text-left hover:text-foreground hover:underline"
              onClick={() => focusElementById(`doc-${clave}`)}
            >
              {etiqueta}
            </button>
          </dt>
          <dd
            className="line-clamp-3 min-w-0 text-right text-[11px] font-medium break-words text-foreground"
            title={valor || undefined}
          >
            {valor || (
              <span className="font-normal text-muted-foreground">—</span>
            )}
          </dd>
        </div>
      ))}
    </>
  );
}
