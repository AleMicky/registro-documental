import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import type { CargaMasivaLocationState } from "../../types";

/** Carpeta desde la que se abrió la carga masiva, preseleccionada. */
export function useCarpetaDeOrigen() {
  const location = useLocation();
  const setSelectedFolder = useCargaMasivaStore((s) => s.setSelectedFolder);
  const targetFolder = (location.state as CargaMasivaLocationState | null)
    ?.targetFolder;

  // La carpeta de origen no reemplaza la de una carga en curso.
  useEffect(() => {
    if (targetFolder && !useCargaMasivaStore.getState().isUploading) {
      setSelectedFolder(targetFolder);
    }
  }, [targetFolder, setSelectedFolder]);

  return targetFolder;
}
