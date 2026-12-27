import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResincronizarDocumentoMutation } from "../hooks/useResincronizarDocumento";

/** Botón que aparece solo cuando los metadatos no llegaron a Alfresco. */
export function SyncPendienteAviso({ documentoId }: { documentoId: string }) {
  const mutation = useResincronizarDocumentoMutation();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-6 shrink-0 gap-1 border-amber-500/40 bg-amber-500/10 px-2 text-[11px] text-amber-700 dark:text-amber-400"
      disabled={mutation.isPending}
      onClick={(event) => {
        event.stopPropagation();
        mutation.mutate(documentoId);
      }}
    >
      {mutation.isPending ? (
        <Loader2 className="size-3 animate-spin" />
      ) : (
        <RefreshCw className="size-3" />
      )}
      Sin sincronizar · Reintentar
    </Button>
  );
}
