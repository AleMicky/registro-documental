export {
  useApplyPlantillaMutation,
  useAreasQuery,
  useCorrelativosSeriesQuery,
  useMetadatosCamposQuery,
  usePlantillasQuery,
  usePreviewCorrelativoQuery,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
} from "./hooks/useCatalogos";
export { CatalogosPage } from "./pages/CatalogosPage";
export { applyPlantillaFormSchema, type ApplyPlantillaFormValues } from "./schemas/catalogos.schema";
export { sugerirCodigoDocumental } from "./services/catalogos.service";
export * from "./types/catalogos.types";
