import { ConfirmDialog } from "@/components/common";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";

export function CargaMasivaVaciar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      title="Vaciar el lote"
      description="Se quitarán todos los archivos del lote y los datos que completaste. Los documentos ya registrados se conservan."
      confirmLabel="Vaciar"
      onCancel={onClose}
      onConfirm={() => {
        useCargaMasivaStore.getState().vaciar();
        onClose();
      }}
    />
  );
}
