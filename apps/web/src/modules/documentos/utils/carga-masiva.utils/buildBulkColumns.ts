import type {
  BulkColumnDef,
  BulkDestinationMode,
  BulkRowItem,
} from "@/modules/documentos/types";

export const BULK_SOFT_WARNING_THRESHOLD = 50;

export let rowCounter = 0;

export function nextBulkRowId(): string {
  rowCounter += 1;
  return `bulk-row-${Date.now()}-${rowCounter}`;
}

export function deriveTitleFromFileName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return (cleaned || withoutExt || fileName).slice(0, 255);
}

export function buildBulkColumns({
  destinationMode,
}: {
  destinationMode: BulkDestinationMode;
}): BulkColumnDef[] {
  const standard: BulkColumnDef[] = [
    {
      key: "titulo",
      label: "Título",
      required: true,
      widthClass: "min-w-[230px] w-[240px]",
      kind: "text",
    },
    {
      key: "codigo",
      label: "Código",
      widthClass: "min-w-[140px] w-[150px]",
      kind: "text",
    },
    {
      key: "tipoDocumental",
      label: "Tipo documental",
      widthClass: "min-w-[175px] w-[185px]",
      kind: "select",
    },
    {
      key: "confidencialidad",
      label: "Confidencialidad",
      widthClass: "min-w-[135px] w-[145px]",
      kind: "select",
    },
  ];

  if (destinationMode === "per_row") {
    standard.push({
      key: "expedienteId",
      label: "Expediente",
      widthClass: "min-w-[200px] w-[210px]",
      kind: "select",
    });
  }

  standard.push({
    key: "descripcion",
    label: "Descripción",
    widthClass: "min-w-[200px] w-[220px]",
    kind: "text",
  });

  return standard;
}

export function isColumnApplicableToRow(
  _col: BulkColumnDef,
  _row: BulkRowItem,
): boolean {
  return true;
}

export function getCellDisplayValue(
  row: BulkRowItem,
  col: BulkColumnDef,
): string {
  return row[col.key] ?? "";
}

export function applyCellValueToRow(
  row: BulkRowItem,
  col: BulkColumnDef,
  value: unknown,
): BulkRowItem {
  return {
    ...row,
    [col.key]: typeof value === "string" ? value : String(value ?? ""),
    status: row.status === "error" ? "pending" : row.status,
    errorMessage: row.status === "error" ? null : row.errorMessage,
  };
}
