export {
  BULK_SOFT_WARNING_THRESHOLD,
  nextBulkRowId,
  deriveTitleFromFileName,
  buildBulkColumns,
  isColumnApplicableToRow,
  getCellDisplayValue,
  applyCellValueToRow,
  celdaVacia,
} from "@/modules/documentos/utils/carga-masiva.utils/buildBulkColumns";
export {
  validateBulkRows,
  filasARegistrar,
  buildCreatePayloadFromRow,
  coercePastedCellValue,
} from "@/modules/documentos/utils/carga-masiva.utils/validateBulkRows";
export { parseClipboardGrid } from "@/modules/documentos/utils/carga-masiva.utils/parseClipboardGrid";
