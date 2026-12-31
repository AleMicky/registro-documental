import { useEffect } from "react";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";

/** Agrega al lote los archivos soltados en «Mis espacios». */
export function useArchivosSoltados(onFilesAdded: (files: File[]) => void) {
  useEffect(() => {
    const { archivosSoltados } = useCargaMasivaStore.getState();
    if (archivosSoltados.length === 0) return;
    useCargaMasivaStore.setState({ archivosSoltados: [] });
    onFilesAdded(archivosSoltados);
  }, [onFilesAdded]);
}
