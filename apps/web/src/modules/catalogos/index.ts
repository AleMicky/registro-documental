export { CampoMetadatoFormDialog } from "./components/CampoMetadatoFormDialog";
export { CamposDocumentoTab } from "./components/CamposDocumentoTab";
export {
  DynamicCampoControl,
  type DynamicCatalogOption,
} from "./components/DynamicCampoControl";
export {
  useApplyPlantillaMutation,
  useCamposDocumentoMutations,
  useCamposDocumentoQuery,
  useCreateEsquemaCodificacionMutation,
  useDeleteEsquemaCodificacionMutation,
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
  useUpdateEsquemaCodificacionMutation,
} from "./hooks";
export { CatalogosPage } from "./pages/CatalogosPage";
export {
  type EsquemaCodificacionFormValues,
  esquemaCodificacionFormSchema,
} from "./schemas/esquema-codificacion.schema";
export {
  type ApplyPlantillaFormValues,
  applyPlantillaFormSchema,
} from "./schemas/plantillas.schema";
export type { CatCampoDocumentoItem } from "./services/campos-documento.service";
export type { CatEsquemaCodificacionItem } from "./services/esquema-codificacion.service";
export { sugerirCodigoDocumental } from "./services/tipos-documentales.service";
export * from "./types";
