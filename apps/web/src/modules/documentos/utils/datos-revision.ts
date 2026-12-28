import { NONE_VALUE } from "../components/form/documento-form.constants";
import type { DocumentoFichaFormValues } from "../schemas";

interface DatosDeRevision {
  values: DocumentoFichaFormValues;
  archivo?: string | null;
  destino?: string | null;
  proyecto?: string | null;
  tipo?: string | null;
  /** Campos del motor, para mostrar su etiqueta y no la clave interna. */
  campos: { clave: string; etiqueta: string }[];
}

/** Filas del resumen que se confirma antes de guardar. */
export function datosDeRevision({
  values,
  archivo,
  destino,
  proyecto,
  tipo,
  campos,
}: DatosDeRevision): [string, string | null | undefined][] {
  const elegido = (valor?: string) => (valor === NONE_VALUE ? "" : valor);

  const etiquetas = new Map(campos.map((c) => [c.clave, c.etiqueta]));
  return [
    ["Archivo", archivo],
    ["Destino", destino],
    ["Proyecto", proyecto],
    ["Título", values.titulo],
    ["Tipo documental", tipo],
    ["Confidencialidad", elegido(values.confidencialidad)],
    ["Descripción", values.descripcion],
    ["Código de origen", values.codigoOrigen],
    ["Etapa", elegido(values.etapaCodigo)],
    ["Especialidad", elegido(values.especialidadCodigo)],
    [
      "Fecha del documento",
      values.fechaNoIdentificada ? "No identificada" : values.fechaDocumento,
    ],
    ["Responsable", values.responsable],
    ["Elaboró", values.elaboro],
    ["Revisó", values.revisoTexto],
    ["Aprobó", values.aprobo],
    ["Evidencia de aprobación", values.evidenciaAprobacion],
    ["Palabras clave", values.palabrasClave?.join(", ")],
    ["Proyectos relacionados", values.proyectosRelacionadosTexto],
    ...Object.entries(values.metadatosExtra ?? {}).map(
      ([clave, valor]): [string, string] => [
        etiquetas.get(clave) ?? clave,
        valor,
      ],
    ),
  ];
}
