import { useEffect } from "react";
import { toast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth.store";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import {
  borrarBorrador,
  guardarBorrador,
  leerBorrador,
} from "../../utils/borrador-idb";

const store = useCargaMasivaStore;

async function recuperar(usuario: string) {
  const borrador = await leerBorrador(usuario).catch(() => null);
  if (useAuthStore.getState().user?.id !== usuario) return;
  if (!borrador?.rows.length || store.getState().rows.length > 0) {
    store.setState({ listo: true });
    return;
  }
  store.setState({
    ...borrador,
    listo: true,
    // Lo que quedó a medias pudo haberse registrado igual en el servidor.
    rows: borrador.rows.map((row) =>
      row.status === "uploading"
        ? {
            ...row,
            status: "error",
            errorMessage:
              "La carga se interrumpió. Revisa en Documentos antes de reintentar.",
          }
        : row,
    ),
  });
  toast.info("Recuperamos tu carga masiva preguardada.");
}

/** Recupera el preguardado al entrar y lo mantiene al día. */
export function useBorradorCarga() {
  const usuario = useAuthStore((s) => s.user?.id);
  const listo = useCargaMasivaStore((s) => s.listo);

  useEffect(() => {
    if (!usuario) return;
    if (!listo) {
      void recuperar(usuario);
      return;
    }

    let espera: ReturnType<typeof setTimeout>;
    let cola = Promise.resolve();
    let avisado = false;

    const guardar = () => {
      const { rows, selectedFolder, modo } = store.getState();
      const terminado = rows.every((r) => r.status === "success");
      cola = cola
        .then(() =>
          terminado
            ? borrarBorrador(usuario)
            : guardarBorrador(usuario, { rows, selectedFolder, modo }),
        )
        .catch(() => {
          if (avisado) return;
          avisado = true;
          toast.warning(
            "No se pudo preguardar la carga",
            "No cierres la pestaña: el navegador no tiene espacio o lo bloquea.",
          );
        });
    };

    const dejarDeOir = store.subscribe((s, previo) => {
      if (
        s.rows === previo.rows &&
        s.selectedFolder === previo.selectedFolder &&
        s.modo === previo.modo
      ) {
        return;
      }
      // Al cerrar sesión el lote se vacía, pero el preguardado se conserva.
      if (!s.listo) return;
      clearTimeout(espera);
      espera = setTimeout(guardar, 600);
    });

    return () => {
      clearTimeout(espera);
      dejarDeOir();
    };
  }, [usuario, listo]);
}
