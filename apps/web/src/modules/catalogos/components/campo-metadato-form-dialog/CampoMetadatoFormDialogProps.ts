import type {
  CampoAmbito,
  CatCampoDocumentoItem,
} from "@/modules/catalogos/services/campos-documento.service";

export interface CampoMetadatoFormDialogProps {
  open: boolean;
  /** Si se indica, el diálogo edita este campo en lugar de crear uno. */
  campo?: CatCampoDocumentoItem;
  defaultAmbito?: CampoAmbito;
  lockAmbito?: boolean;
  /** Sitio dueño del campo nuevo; sin él, el campo es global. */
  siteId?: string;
  onCreated?: (campo: CatCampoDocumentoItem) => void;
  onClose: () => void;
}
