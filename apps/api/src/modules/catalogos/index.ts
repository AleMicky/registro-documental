export { CatalogosModule } from './catalogos.module';
export {
  CatalogosService,
  type ApplyPlantillaResult,
  type CorrelativoEmitResult,
  type CorrelativoPreviewResponse,
  type CorrelativoSerieWithCounter,
  type RetencionAlertaItem,
  type RetencionAlertasResponse,
} from './catalogos.service';
export { CatArea } from './entities/cat-area.entity';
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
