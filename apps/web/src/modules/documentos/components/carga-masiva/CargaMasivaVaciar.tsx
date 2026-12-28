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
      title="Vaciar toda la grilla"
      description="Se quitarán todas las filas de la hoja de carga masiva. Los documentos ya registrados permanecerán guardados en el sistema."
      confirmLabel="Vaciar"
      onCancel={onClose}
      onConfirm={() => {
        useCargaMasivaStore.setState({
          rows: [],
          selectedIds: new Set(),
          bannerError: null,
          modo: null,
        });
        onClose();
      }}
    />
  );
}
