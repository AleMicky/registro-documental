import type { CampoAmbito } from "@/modules/catalogos/services/campos-documento.service";

export interface CampoMetadatoFormDialogProps {
  open: boolean;
  defaultAmbito?: CampoAmbito;
  lockAmbito?: boolean;
  onClose: () => void;
}
