import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import type {
  CargaMasivaLocationState,
  SelectedSpaceFolder,
} from "../../types";

/** La carpeta de origen, si el lote en curso va hacia otra. */
function conflicto(
  origen: SelectedSpaceFolder | null | undefined,
): SelectedSpaceFolder | null {
  const { rows, selectedFolder, isUploading } = useCargaMasivaStore.getState();
  const enCurso = rows.some((r) => r.status !== "success");
  return origen &&
    enCurso &&
    !isUploading &&
    selectedFolder &&
    selectedFolder.folderId !== origen.folderId
    ? origen
    : null;
}

/**
 * Carpeta desde la que se abrió la carga masiva, preseleccionada. Si ya hay un
 * lote hacia otra carpeta, queda en `porDecidir` hasta que la persona elija.
 */
export function useCarpetaDeOrigen() {
  const location = useLocation();
  const navigate = useNavigate();
  const targetFolder = (location.state as CargaMasivaLocationState | null)
    ?.targetFolder;
  const [porDecidir, setPorDecidir] = useState(() => conflicto(targetFolder));

  useEffect(() => {
    if (!targetFolder) return;
    const { rows, selectedFolder, isUploading, archivosSoltados } =
      useCargaMasivaStore.getState();
    const enCurso = rows.some((r) => r.status !== "success");

    if (!isUploading) {
      if (!enCurso) {
        useCargaMasivaStore.setState({
          selectedFolder: targetFolder,
          // Los archivos nuevos no se mezclan con un lote ya terminado.
          ...(archivosSoltados.length > 0 && { rows: [], ultimoCambio: null }),
        });
      } else if (!selectedFolder) {
        useCargaMasivaStore.setState({ selectedFolder: targetFolder });
      }
    }
    // El historial la conserva: al recargar volvería a imponerse.
    navigate(".", { replace: true, state: null });
  }, [targetFolder, navigate]);

  return {
    vieneDeCarpeta: Boolean(targetFolder),
    porDecidir,
    mantener: () => setPorDecidir(null),
    cambiar: () => {
      useCargaMasivaStore.setState({ selectedFolder: porDecidir });
      setPorDecidir(null);
    },
  };
}
