export { CatalogosModule } from './catalogos.module';
export { CatalogosService } from './catalogos.service';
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
  PlantillasService,
  TiposDocumentalesService,
} from './services';
export type {
  ApplyPlantillaResult,
  RetencionAlertaItem,
  RetencionAlertasResponse,
  SugerirCodigoResponse,
} from './types';
