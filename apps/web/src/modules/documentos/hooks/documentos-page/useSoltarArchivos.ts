import { useNavigate } from "react-router-dom";
import { toast } from "@/lib/toast";
import { useArchivosAdmitidos } from "@/modules/documentos/hooks/useArchivosAdmitidos";
import type {
  CargaMasivaLocationState,
  SelectedSpaceFolder,
} from "@/modules/documentos/types";
import { carpetasDe } from "@/modules/documentos/utils/archivos-carpeta";
import { useDocumentosNavStore } from "@/store";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";

/**
 * Archivos soltados sobre la carpeta abierta: uno va al formulario; varios, o
 * una carpeta entera, a la carga masiva con el destino ya elegido.
 */
export function useSoltarArchivos(
  folder: SelectedSpaceFolder | null | undefined,
  onUno: (folder: SelectedSpaceFolder) => void,
) {
  const navigate = useNavigate();
  const { filtrar } = useArchivosAdmitidos();

  return (files: File[]) => {
    if (!folder) return;
    if (files.length === 0) {
      toast.info("No se encontraron archivos para agregar.");
      return;
    }
    if (files.length === 1 && carpetasDe(files[0]).length === 0) {
      useDocumentosNavStore.getState().setPendingFile(files[0]);
      onUno(folder);
      return;
    }

    const admitidos = filtrar(files);
    if (admitidos.length === 0) return;

    // Un lote sin terminar no debe cambiar de destino ni mezclarse con otro.
    const lote = useCargaMasivaStore.getState();
    const pendiente = lote.rows.some((row) => row.status !== "success");
    if (!lote.listo || lote.isUploading) {
      toast.error(
        "La carga masiva está ocupada",
        "Espera a que termine y vuelve a soltar los archivos.",
      );
      return;
    }
    if (pendiente && lote.selectedFolder?.folderId !== folder.folderId) {
      toast.error(
        "Ya tienes una carga masiva sin terminar",
        `Va hacia «${lote.selectedFolder?.folderName ?? "otra carpeta"}». Termínala o vacíala antes de empezar otra.`,
      );
      return;
    }

    useCargaMasivaStore.setState({ archivosSoltados: admitidos });
    const state: CargaMasivaLocationState = { targetFolder: folder };
    navigate("/carga-masiva", { state });
  };
}
