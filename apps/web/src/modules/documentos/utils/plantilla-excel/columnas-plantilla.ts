import type { CatTipoDocumental } from "@/modules/catalogos";
import type { CampoOpcionItem } from "@/modules/catalogos/types/campo-opciones.types";
import type { BulkColumnDef } from "../../types";

export const HOJA_DATOS = "Datos";
export const COLUMNA_ID = "ID (no modificar)";
export const COLUMNA_ARCHIVO = "Archivo (no modificar)";

export interface ListasPlantilla {
  tipos: CatTipoDocumental[];
  niveles: { value: string; label: string }[];
  opcionesCampo: CampoOpcionItem[];
}

export interface ColumnaPlantilla {
  col: BulkColumnDef;
  encabezado: string;
  /** Null si la columna admite texto libre. */
  opciones: { value: string; label: string }[] | null;
  multiple: boolean;
  /** Opciones del campo, para respetar sus dependencias al importar. */
  dependientes: CampoOpcionItem[];
}

function opcionesDe(col: BulkColumnDef, listas: ListasPlantilla) {
  if (col.key === "tipoDocumental") {
    return listas.tipos.map((t) => ({
      value: t.codigo,
      label: `${t.codigo} — ${t.nombre}`,
    }));
  }
  if (col.key === "confidencialidad") return listas.niveles;

  const { campo } = col;
  if (!campo) return null;
  if (campo.tipoControl === "BOOLEANO") {
    return [
      { value: "true", label: "Sí" },
      { value: "false", label: "No" },
    ];
  }
  if (campo.tipoControl === "SELECT_CATALOGO") {
    return col.opciones?.[campo.catalogoFuente ?? ""] ?? [];
  }
  if (
    campo.tipoControl === "SELECCION" ||
    campo.tipoControl === "SELECCION_MULTIPLE"
  ) {
    return listas.opcionesCampo
      .filter((o) => o.campoId === campo.id)
      .map((o) => ({ value: o.codigo, label: `${o.codigo} — ${o.valor}` }));
  }
  return null;
}

/** Encabezados y listas; la descarga y la lectura deben coincidir. */
export function columnasPlantilla(
  columns: BulkColumnDef[],
  listas: ListasPlantilla,
): ColumnaPlantilla[] {
  const usados = new Set<string>();
  return columns.map((col) => {
    const base = col.required ? `${col.label} *` : col.label;
    const encabezado = usados.has(base) ? `${base} (${col.key})` : base;
    usados.add(base);
    return {
      col,
      encabezado,
      opciones: opcionesDe(col, listas),
      multiple: col.campo?.tipoControl === "SELECCION_MULTIPLE",
      dependientes: listas.opcionesCampo.filter(
        (o) => o.campoId === col.campo?.id,
      ),
    };
  });
}
