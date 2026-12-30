import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDocumentoRelacionesStore } from "@/store";
import {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "../DocumentoPreviewDialog";
import { RelacionesList } from "./RelacionesList";
import { RelacionForm } from "./RelacionForm";

export function DocumentoRelacionesDialog() {
  const documento = useDocumentoRelacionesStore((state) => state.documento);
  const cerrar = useDocumentoRelacionesStore((state) => state.cerrar);
  const [vista, setVista] = useState<PreviewDocumentTarget | null>(null);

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
            Enlaza este documento con otros: sus anexos, el que reemplaza o el
            que responde. Solo crea el enlace; no mueve ni cambia los archivos.
          </DialogDescription>
        </DialogHeader>

        {documento && (
          <>
            <div className="min-w-0 rounded-md border bg-muted/30 p-3 text-xs">
              <p className="font-medium break-words">{documento.titulo}</p>
              {documento.codigo && (
                <p className="font-mono break-words text-muted-foreground">
                  {documento.codigo}
                </p>
              )}
            </div>
            <RelacionesList
              documentoId={documento.id}
              onVer={(otro) =>
                setVista({
                  nodeId: otro.alfrescoNodeId,
                  fileName: otro.nombreArchivo,
                  title: otro.titulo,
                  mimeType: otro.mimeType,
                })
              }
            />
            <RelacionForm key={documento.id} documento={documento} />
          </>
        )}

        <DocumentoPreviewDialog target={vista} onClose={() => setVista(null)} />
      </DialogContent>
    </Dialog>
  );
}
