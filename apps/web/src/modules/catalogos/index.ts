export { CampoMetadatoFormDialog } from "./components/CampoMetadatoFormDialog";
export {
  DynamicCampoControl,
  type DynamicCatalogOption,
} from "./components/DynamicCampoControl";
export {
  useApplyPlantillaMutation,
  useCamposDocumentoMutations,
  useCamposDocumentoQuery,
  useEspecialidadesQuery,
  useEsquemaCodificacionActivoQuery,
  useEsquemasCodificacionQuery,
  useEstadosDocumentalesQuery,
  useEtapasQuery,
  useMatrizCodificacionQuery,
  useNivelesConfidencialidadQuery,
  usePalabrasClaveQuery,
  useParametrosRepositorioQuery,
  usePlantillasQuery,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
} from "./hooks";
export { CatalogosPage } from "./pages/CatalogosPage";
export {
  type ApplyPlantillaFormValues,
  applyPlantillaFormSchema,
} from "./schemas/plantillas.schema";
export type { CatCampoDocumentoItem } from "./services/campos-documento.service";
export { sugerirCodigoDocumental } from "./services/tipos-documentales.service";
export * from "./types";
