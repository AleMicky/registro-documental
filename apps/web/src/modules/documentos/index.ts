export {
  useCreateDocumentoMutation,
  useDeleteDocumentoMutation,
  useDocumentosQuery,
  useDocumentoVersionsQuery,
  useUploadDocumentoVersionMutation,
} from "./hooks/useDocumentos";
export { DocumentosPage } from "./pages/DocumentosPage";
export * from "./schemas/documento.schema";
export * from "./services/documentos.service";
export * from "./types/documento.types";
