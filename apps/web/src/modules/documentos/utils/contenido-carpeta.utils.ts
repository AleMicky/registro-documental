import type { FolderDocumentItem } from "@/modules/documentos/types";

export type OrdenArchivosCampo = "nombre" | "fecha" | "tamano" | "estado";

export interface OrdenArchivos {
  campo: OrdenArchivosCampo;
  desc: boolean;
}

const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" });

const nombreDe = (item: FolderDocumentItem) =>
  item.documento?.titulo ?? item.nombreArchivo;

/** Los archivos sin el dato van al final en ambos sentidos. */
export function ordenarArchivos(
  items: FolderDocumentItem[],
  { campo, desc }: OrdenArchivos,
  etiquetaEstado: (codigo: string) => string,
): FolderDocumentItem[] {
  const valorDe = (item: FolderDocumentItem): string | number | null => {
    if (campo === "nombre") return nombreDe(item);
    if (campo === "tamano") return item.tamanoBytes;
    if (campo === "fecha") {
      return item.modifiedAt ? new Date(item.modifiedAt).getTime() : null;
    }
    return item.documento ? etiquetaEstado(item.documento.estado) : null;
  };

  return items.toSorted((a, b) => {
    const x = valorDe(a);
    const y = valorDe(b);
    if (x === null || y === null) {
      if (x !== y) return x === null ? 1 : -1;
    } else {
      const orden =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : collator.compare(String(x), String(y));
      if (orden !== 0) return desc ? -orden : orden;
    }
    return collator.compare(nombreDe(a), nombreDe(b));
  });
}

/** Valores distintos presentes en la carpeta, para ofrecer solo esos. */
export function valoresPresentes(
  items: FolderDocumentItem[],
  campo: "estado" | "tipoDocumental",
): string[] {
  const valores = items.flatMap((item) => item.documento?.[campo] ?? []);
  return [...new Set(valores)].sort(collator.compare);
}
