export {
  useApplyPlantillaMutation,
  useCorrelativosSeriesQuery,
  useMetadatosCamposQuery,
  usePlantillasQuery,
  usePreviewCorrelativoQuery,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
} from "./hooks";
export { CatalogosPage } from "./pages/CatalogosPage";
export {
  type ApplyPlantillaFormValues,
  applyPlantillaFormSchema,
} from "./schemas/plantillas.schema";
export { sugerirCodigoDocumental } from "./services/tipos-documentales.service";
export * from "./types";
