import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { useBorradorCarga } from "../../hooks/carga-masiva/useBorradorCarga";

/** Estado de la carga en la cabecera y aviso al cerrar la pestaña. */
export function CargaMasivaIndicador() {
  const { pathname } = useLocation();
  const isUploading = useCargaMasivaStore((s) => s.isUploading);
  const progreso = useCargaMasivaStore((s) => s.progreso);
  const resultadoSinVer = useCargaMasivaStore((s) => s.resultadoSinVer);
  const sinGuardar = useCargaMasivaStore(
    (s) => s.isUploading || s.rows.some((r) => r.status !== "success"),
  );
  const enLaPagina = pathname === "/carga-masiva";
  useBorradorCarga();

  useEffect(() => {
    if (enLaPagina && resultadoSinVer) {
      useCargaMasivaStore.setState({ resultadoSinVer: false });
    }
  }, [enLaPagina, resultadoSinVer]);

  useEffect(() => {
    if (!sinGuardar) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [sinGuardar]);

  if (enLaPagina || (!isUploading && !resultadoSinVer)) return null;

  return (
    <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
      <Link to="/carga-masiva">
        {isUploading ? (
          <Loader2 className="size-3.5 animate-spin text-primary" />
        ) : (
          <CheckCircle2 className="size-3.5 text-emerald-600" />
        )}
        <span className="tabular-nums">
          {isUploading ? "Cargando" : "Carga terminada"} {progreso.hechos}/
          {progreso.total}
        </span>
      </Link>
    </Button>
  );
}
