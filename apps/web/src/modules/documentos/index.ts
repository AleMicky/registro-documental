export {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "./components/DocumentoPreviewDialog";
export {
  useBuscarDocumentosQuery,
  useCatalogarDocumentoMutation,
  useCreateDocumentoMutation,
  useDeleteDocumentoMutation,
  useDocumentosQuery,
  useDocumentoVersionsQuery,
  useMoveDocumentoMutation,
  useUpdateDocumentoMutation,
  useUploadDocumentoVersionMutation,
} from "./hooks/useDocumentos";
export { DocumentosPage } from "./pages/DocumentosPage";
export * from "./schemas/documento.schema";
export * from "./services/documentos.service";
export * from "./types/documento.types";
