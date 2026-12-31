import { Loader2, Sparkles } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import type { useDocumentoFormWorkspaceState } from "../../hooks/documento-form-workspace/useDocumentoFormWorkspaceState";
import { useIaHabilitada } from "../../hooks/useIaHabilitada";
import { useSugerenciasIa } from "../../hooks/useSugerenciasIa";

interface DocumentoAutocompletadoProps {
  estado: ReturnType<typeof useDocumentoFormWorkspaceState>;
  folderId?: string;
}

/** Lo que se completó solo desde el archivo y el botón para pedirlo a la IA. */
export function DocumentoAutocompletado({
  estado,
  folderId,
}: DocumentoAutocompletadoProps) {
  const { autocompletado, folderMetaQuery, camposDocQuery } = estado;
  const habilitada = useIaHabilitada();
  const { sugerir, isPending, error, resultado } = useSugerenciasIa({
    form: estado.form,
    file: estado.selectedFile,
    editable: !estado.revision && !estado.isSubmitting,
    campos: camposDocQuery.data ?? [],
    camposVisibles: folderMetaQuery.data?.camposVisibles ?? [],
    parentFolderId: folderId,
    expedienteId: folderId ? undefined : estado.selectedExpediente?.id,
    esDelArchivo: autocompletado.esDelArchivo,
  });
  const cargando = camposDocQuery.isLoading || folderMetaQuery.isLoading;

  return (
    <div className="space-y-2 empty:hidden">
      {habilitada && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/20 px-3.5 py-2.5">
          <p className="min-w-0 flex-1 basis-56 text-xs text-muted-foreground">
            {isPending
              ? "Leyendo el documento. Suele tardar menos de un minuto; un escaneado, más. Puedes seguir completando la ficha."
              : "La IA local lee el archivo y propone los metadatos. No cambia lo que ya escribiste."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={sugerir}
            disabled={isPending || cargando || estado.isSubmitting}
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
            {isPending ? "Leyendo..." : "Sugerir con IA"}
          </Button>
        </div>
      )}

      {error && <ErrorAlert message={getApiErrorMessage(error)} />}

      {resultado ? (
        <div role="status" className="space-y-0.5 text-xs text-muted-foreground">
          <p>
            {resultado.aplicados.length > 0
              ? `La IA propuso: ${resultado.aplicados.join(", ")}. Revísalo antes de guardar.`
              : "La IA no encontró datos nuevos para la ficha."}
          </p>
          {resultado.conservados.length > 0 && (
            <p>Se conservó lo que ya tenías en: {resultado.conservados.join(", ")}.</p>
          )}
          {resultado.ocr && (
            <p>Es un documento escaneado: comprueba nombres y números.</p>
          )}
          {resultado.recortado && (
            <p>Es un documento largo: la IA no leyó la parte central.</p>
          )}
        </div>
      ) : (
        autocompletado.campos.length > 0 && (
          <p role="status" className="text-xs text-muted-foreground">
            Se completó desde el archivo: {autocompletado.campos.join(", ")}.
            Revísalo antes de guardar.
          </p>
        )
      )}
    </div>
  );
}
