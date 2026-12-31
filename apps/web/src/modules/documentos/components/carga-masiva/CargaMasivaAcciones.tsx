import { ArrowRight, Loader2, Play, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCargaMasivaStore } from "@/store/carga-masiva.store";
import { useLecturaAdelantada } from "../../hooks/carga-masiva/useLecturaAdelantada";
import { detenerSugerencias } from "../../services/sugerencias-ia-cola";
import { contar } from "../../utils/carga-masiva.utils/contar";
import type { BulkStep } from "../../utils/carga-masiva.utils/pasoInicial";
import { CargaMasivaNavegacion } from "./CargaMasivaNavegacion";

interface Props {
  step: BulkStep;
  /** Motivo por el que no se puede avanzar en este paso. */
  blockedReason: string | null;
  isUploading: boolean;
  isStopping: boolean;
  /** Filas que se registrarían ahora y las que quedarían fuera. */
  listas: number;
  incompletas: number;
  /** Solo quedan filas que ya fallaron. */
  esReintento: boolean;
  /** El resumen previo está abierto. */
  confirmando: boolean;
  onIr: (step: BulkStep) => void;
  onRegistrar: () => void;
  onConfirmar: () => void;
  onDetener: () => void;
}

const BOTON = "h-8 gap-1.5 px-3.5 text-xs";

/** La acción principal según el paso, siempre en la misma barra. */
export function CargaMasivaAcciones({
  step,
  blockedReason: motivo,
  isUploading,
  isStopping,
  listas,
  incompletas,
  esReintento,
  confirmando,
  onIr,
  onRegistrar,
  onConfirmar,
  onDetener,
}: Props) {
  const ia = useCargaMasivaStore((s) => s.ia);
  const iaLeyendo = Boolean(ia?.control);
  const avanceIa = iaLeyendo
    ? `La IA está leyendo ${ia!.hechos + 1} de ${ia!.total}`
    : null;
  useLecturaAdelantada(!motivo && !isUploading && (step === 2 || step === 3));
  // Registrar a medio leer dejaría documentos sin lo que propone la IA.
  const blockedReason =
    motivo ??
    (iaLeyendo && step >= 3
      ? `${avanceIa}: espera o detenla para registrar`
      : null);
  if (isUploading) {
    return (
      <CargaMasivaNavegacion mensaje="Lo ya registrado se conserva aunque detengas la carga.">
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={isStopping}
          className={BOTON}
          onClick={onDetener}
        >
          {isStopping ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Square className="size-3" />
          )}
          {isStopping ? "Deteniendo..." : "Detener carga"}
        </Button>
      </CargaMasivaNavegacion>
    );
  }

  if (confirmando) {
    return (
      <CargaMasivaNavegacion
        backLabel="Volver a corregir"
        onBack={() => onIr(3)}
        mensaje={blockedReason}
      >
        <Button
          type="button"
          size="sm"
          className={BOTON}
          disabled={Boolean(blockedReason) || listas === 0}
          onClick={onConfirmar}
        >
          <Upload className="size-3.5" />
          Confirmar y registrar
        </Button>
      </CargaMasivaNavegacion>
    );
  }

  // El resultado trae sus propias acciones.
  if (step === 4) return null;

  if (step === 3) {
    const situacion =
      incompletas > 0
        ? `${contar(listas, "lista")} · ${incompletas} por corregir`
        : null;
    return (
      <CargaMasivaNavegacion
        onBack={() => onIr(2)}
        mensaje={blockedReason ?? situacion}
      >
        {iaLeyendo && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={BOTON}
            onClick={detenerSugerencias}
          >
            <Square className="size-3" />
            Detener IA
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          className={BOTON}
          disabled={Boolean(blockedReason) || listas === 0}
          onClick={onRegistrar}
        >
          <Play className="size-3.5" />
          {esReintento ? "Reintentar" : "Registrar"}{" "}
          {contar(listas, "documento")}
        </Button>
      </CargaMasivaNavegacion>
    );
  }

  return (
    <CargaMasivaNavegacion
      onBack={step === 2 ? () => onIr(1) : undefined}
      mensaje={blockedReason ?? avanceIa}
    >
      <Button
        type="button"
        size="sm"
        className={BOTON}
        disabled={Boolean(blockedReason)}
        onClick={() => onIr(step === 1 ? 2 : 3)}
      >
        Continuar
        <ArrowRight className="size-3.5" />
      </Button>
    </CargaMasivaNavegacion>
  );
}
