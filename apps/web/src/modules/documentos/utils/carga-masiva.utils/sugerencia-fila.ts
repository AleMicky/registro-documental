import type { BulkRowItem } from "@/modules/documentos/types";
import type { ValorSugerido } from "../../types/sugerencias-ia.types";
import { textoSugerido } from "../repartir-sugerencias";
import { deriveTitleFromFileName } from "./buildBulkColumns";

/**
 * Guarda lo propuesto en su propia capa; lo editado siempre tiene prioridad.
 * Con null, el archivo no se pudo leer.
 */
export function aplicarSugerenciaAFila(
  row: BulkRowItem,
  valores: Record<string, ValorSugerido> | null,
  iaCarpeta?: string,
): BulkRowItem {
  if (row.status === "success" || row.status === "uploading") return row;
  const deIa = Object.fromEntries(
    Object.entries(valores ?? {}).map(([clave, v]) => [clave, textoSugerido(v)]),
  );
  // El título no tiene capas: solo se cambia si nadie lo escribió.
  const automatico = [
    "",
    deriveTitleFromFileName(row.file.name),
    row.delArchivo.titulo,
    row.deIa?.titulo,
  ].includes(row.titulo.trim());
  return {
    ...row,
    deIa,
    iaCarpeta,
    ilegible: valores === null,
    titulo: automatico && deIa.titulo ? deIa.titulo : row.titulo,
  };
}

/**
 * Las marcadas o, sin marcas, las visibles que la IA aún no leyó para esta
 * carpeta. Marcar una fila ya leída permite repetirla.
 */
export function filasPorSugerir(
  visibles: BulkRowItem[],
  marcadas: Set<string>,
  folderId?: string,
): BulkRowItem[] {
  return visibles.filter(
    (r) =>
      (r.status === "pending" || r.status === "error") &&
      (marcadas.size > 0 ? marcadas.has(r.id)
        : !r.deIa || r.iaCarpeta !== folderId),
  );
}
