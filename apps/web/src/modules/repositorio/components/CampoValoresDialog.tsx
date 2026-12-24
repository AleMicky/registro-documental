import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type CatCampoDocumentoItem,
  EspecialidadesTab,
  EtapasTab,
  PalabrasClaveTab,
  TiposDocumentalesTab,
} from "@/modules/catalogos";

/** Campos cuyos valores salen de un catálogo administrable por sitio. */
export const CATALOGOS_DE_SITIO = {
  "tipos-documentales": TiposDocumentalesTab,
  especialidades: EspecialidadesTab,
  etapas: EtapasTab,
  "palabras-clave": PalabrasClaveTab,
};

interface CampoValoresDialogProps {
  campo: CatCampoDocumentoItem;
  siteId: string;
  onClose: () => void;
}

export function CampoValoresDialog({
  campo,
  siteId,
  onClose,
}: CampoValoresDialogProps) {
  const Catalogo =
    CATALOGOS_DE_SITIO[campo.catalogoFuente as keyof typeof CATALOGOS_DE_SITIO];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Valores de {campo.etiqueta}</DialogTitle>
          <DialogDescription>
            Administra los valores que se pueden elegir en este campo dentro del
            sitio.
          </DialogDescription>
        </DialogHeader>
        {Catalogo && <Catalogo siteId={siteId} />}
      </DialogContent>
    </Dialog>
  );
}
