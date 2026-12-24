export { CampoMetadatoFormDialog } from "./components/CampoMetadatoFormDialog";
export { CampoOpcionesPanel } from "./components/campo-opciones/CampoOpcionesPanel";
export { useCampoOpcionesQuery } from "./hooks/useCampoOpciones";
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
export { TIPOS_CONTROL_OPTIONS } from "./schemas/campos-documento.schema";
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
