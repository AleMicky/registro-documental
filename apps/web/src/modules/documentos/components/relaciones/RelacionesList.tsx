import { Link2, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  TableSkeleton,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import {
  useEliminarRelacionMutation,
  useRelacionesQuery,
  useSincronizarRelacionMutation,
} from "../../hooks/useDocumentoRelaciones";
import type { DocumentoRelacion } from "../../types/relaciones.types";

interface RelacionesListProps {
  documentoId: string;
  onVer: (documento: DocumentoRelacion["documento"]) => void;
}

export function RelacionesList({ documentoId, onVer }: RelacionesListProps) {
  const query = useRelacionesQuery(documentoId);
  const eliminar = useEliminarRelacionMutation(documentoId);
  const sincronizar = useSincronizarRelacionMutation(documentoId);
  const [porQuitar, setPorQuitar] = useState<DocumentoRelacion | null>(null);
  const error = query.error ?? eliminar.error ?? sincronizar.error;

  if (query.isLoading) {
    return <TableSkeleton rows={2} rowClassName="h-10 w-full" />;
  }

  return (
    <div className="min-w-0 space-y-2">
      {error && <ErrorAlert message={getApiErrorMessage(error)} />}

      {query.data?.length === 0 && (
        <EmptyState
          icon={<Link2 className="size-8" />}
          title="Todavía no hay documentos relacionados"
          description="Agrega el primero con el formulario de abajo."
        />
      )}

      {query.data?.map((relacion) => (
        <div
          key={relacion.id}
          className="flex items-start justify-between gap-2 rounded-lg border p-3 text-xs"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">{relacion.etiqueta}</Badge>
              <span className="font-mono text-muted-foreground">
                {relacion.documento.codigo ?? relacion.documento.revision}
              </span>
              {relacion.syncPendiente && (
                <Badge variant="secondary">Pendiente en Alfresco</Badge>
              )}
            </div>
            <button
              type="button"
              title="Ver documento"
              className="text-left font-medium break-words whitespace-normal text-primary hover:underline"
              onClick={() => onVer(relacion.documento)}
            >
              {relacion.documento.titulo}
            </button>
            {relacion.observacion && (
              <p className="whitespace-normal text-muted-foreground">
                {relacion.observacion}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-0.5">
            {relacion.syncPendiente && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Reintentar en Alfresco"
                title="Reintentar en Alfresco"
                disabled={sincronizar.isPending}
                onClick={() => sincronizar.mutate(relacion.id)}
              >
                <RefreshCw className="size-3.5" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-destructive"
              aria-label="Quitar relación"
              title="Quitar relación"
              onClick={() => setPorQuitar(relacion)}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      ))}

      <ConfirmDialog
        open={Boolean(porQuitar)}
        title="Quitar relación"
        description={`Se quitará el vínculo con "${porQuitar?.documento.titulo ?? ""}". Los documentos no se eliminan.`}
        confirmLabel="Quitar"
        variant="destructive"
        isLoading={eliminar.isPending}
        onCancel={() => setPorQuitar(null)}
        onConfirm={() => {
          if (!porQuitar) return;
          eliminar.mutate(porQuitar.id, {
            onSettled: () => setPorQuitar(null),
          });
        }}
      />
    </div>
  );
}
