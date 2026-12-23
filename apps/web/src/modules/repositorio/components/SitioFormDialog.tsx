import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { type SitioFormDialogProps } from "@/modules/repositorio/components/sitio-form-dialog/SitioFormDialog.shared";
import { CreateSitioForm } from "@/modules/repositorio/components/sitio-form-dialog/CreateSitioForm";
import { UpdateSitioForm } from "@/modules/repositorio/components/sitio-form-dialog/UpdateSitioForm";

export function SitioFormDialog({
  open,
  sitio,
  isSubmitting,
  errorMessage,
  onClose,
  onCreate,
  onUpdate,
}: SitioFormDialogProps) {
  const isEditing = Boolean(sitio);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar sitio de Alfresco" : "Nuevo sitio en Alfresco"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualiza el nombre, descripción o visibilidad del espacio documental."
              : "Crea un espacio colaborativo con su propia biblioteca de documentos y permisos."}
          </DialogDescription>
        </DialogHeader>

        {open &&
          (sitio ? (
            <UpdateSitioForm
              key={sitio.id}
              sitio={sitio}
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              onClose={onClose}
              onUpdate={onUpdate}
            />
          ) : (
            <CreateSitioForm
              key="new-site"
              isSubmitting={isSubmitting}
              errorMessage={errorMessage}
              onClose={onClose}
              onCreate={onCreate}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}
