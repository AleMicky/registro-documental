export { CampoMetadatoFormDialog } from "./components/CampoMetadatoFormDialog";
export { CamposDocumentoTab } from "./components/CamposDocumentoTab";
export { EspecialidadesTab } from "./components/EspecialidadesTab";
export { EtapasTab } from "./components/EtapasTab";
export { PalabrasClaveTab } from "./components/PalabrasClaveTab";
export { TiposDocumentalesTab } from "./components/TiposDocumentalesTab";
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
