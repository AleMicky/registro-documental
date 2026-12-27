import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDocumentoRelacionesStore } from "@/store";
import { RelacionesList } from "./RelacionesList";
import { RelacionForm } from "./RelacionForm";

export function DocumentoRelacionesDialog() {
  const documento = useDocumentoRelacionesStore((state) => state.documento);
  const cerrar = useDocumentoRelacionesStore((state) => state.cerrar);

  return (
    <Dialog
      open={Boolean(documento)}
      onOpenChange={(open) => {
        if (!open) cerrar();
      }}
    >
      <DialogContent className="max-h-[85vh] w-[95vw] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base">
            Documentos relacionados
          </DialogTitle>
          <DialogDescription>
            {documento?.codigo ?? documento?.titulo}
          </DialogDescription>
        </DialogHeader>

        {documento && (
          <>
            <RelacionForm key={documento.id} documentoId={documento.id} />
            <RelacionesList documentoId={documento.id} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
