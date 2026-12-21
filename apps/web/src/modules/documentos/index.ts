export {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "./components/DocumentoPreviewDialog";
export {
  useBuscarDocumentosQuery,
  useCatalogarDocumentoMutation,
  useCreateDocumentoMutation,
  useDeleteDocumentoMutation,
  useDocumentoQuery,
  useDocumentosQuery,
  useDocumentoVersionsQuery,
  useMoveDocumentoMutation,
  useUpdateDocumentoMutation,
  useUploadDocumentoVersionMutation,
} from "./hooks/useDocumentos";
export {
  DocumentoFormPage,
  type DocumentoFormLocationState,
  type DocumentoFormMode,
} from "./pages/DocumentoFormPage";
export { DocumentosPage } from "./pages/DocumentosPage";
export * from "./schemas/documento.schema";
export * from "./services/documentos.service";
export * from "./types/documento.types";
