export { DocumentosModule } from './documentos.module';
export * from './dto';
export {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
} from './entities/documento.entity';
export {
  DocumentosAccessService,
  DocumentosBusquedaService,
  DocumentosOperacionesService,
  DocumentosService,
  DocumentosVersionesService,
} from './services';
export type {
  FolderDocumentItem,
  FolderDocumentsResponse,
  SearchDocumentItem,
  SearchDocumentosResponse,
} from './types';
