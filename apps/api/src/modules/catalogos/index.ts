export { CatalogosModule } from './catalogos.module';
export { CatalogosService } from './catalogos.service';
export { CatCorrelativoContador } from './entities/cat-correlativo-contador.entity';
export {
  CatCorrelativoSerie,
  CorrelativoEntidad,
  CorrelativoReinicio,
} from './entities/cat-correlativo-serie.entity';
export {
  CatMetadatoCampo,
  MetadatoTipoDato,
} from './entities/cat-metadato-campo.entity';
export {
  CatPlantillaCarpeta,
  type PlantillaCarpetaNodo,
  type PlantillaCarpetaPermission,
} from './entities/cat-plantilla-carpeta.entity';
export {
  CatTipoDocumental,
  DisposicionFinal,
} from './entities/cat-tipo-documental.entity';
export {
  CorrelativosService,
  MetadatosService,
  PlantillasService,
  TiposDocumentalesService,
} from './services';
export type {
  ApplyPlantillaResult,
  CorrelativoEmitResult,
  CorrelativoPreviewResponse,
  CorrelativoSerieWithCounter,
  RetencionAlertaItem,
  RetencionAlertasResponse,
  SugerirCodigoResponse,
} from './types';
