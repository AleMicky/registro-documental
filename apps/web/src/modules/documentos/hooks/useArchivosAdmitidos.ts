import { toast } from "@/lib/toast";
import { useFormatosPermitidos } from "@/modules/catalogos/hooks/useFormatosPermitidos";
import { useLimiteSubidaQuery } from "@/modules/catalogos/hooks/useFormatosArchivo";

const nombrar = (files: File[]) => {
  const nombres = files.slice(0, 3).map((f) => f.name);
  const resto = files.length - nombres.length;
  return nombres.join(", ") + (resto > 0 ? ` y ${resto} más` : "");
};

/** Descarta, con aviso, lo que la API rechazaría por formato o tamaño. */
export function useArchivosAdmitidos() {
  const { accept, motivoRechazo } = useFormatosPermitidos();
  // Sin el límite todavía, decide la API.
  const maximoMb = useLimiteSubidaQuery().data?.maximoMb;

  const filtrar = (files: File[]): File[] => {
    const conFormato = files.filter((f) => !motivoRechazo(f.name));
    const sinFormato = files.filter((f) => !conFormato.includes(f));
    const pesados = maximoMb
      ? conFormato.filter((f) => f.size > maximoMb * 1024 * 1024)
      : [];

    if (sinFormato.length > 0) {
      toast.error(
        `Se omitieron ${sinFormato.length} archivo(s) con un formato no habilitado`,
        nombrar(sinFormato),
      );
    }
    if (pesados.length > 0) {
      toast.error(
        `Se omitieron ${pesados.length} archivo(s) de más de ${maximoMb} MB`,
        nombrar(pesados),
      );
    }
    return conFormato.filter((f) => !pesados.includes(f));
  };

  return { accept, maximoMb, filtrar };
}
