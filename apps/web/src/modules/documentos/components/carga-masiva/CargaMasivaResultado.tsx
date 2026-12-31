import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FilePlus2,
  FolderOpen,
  Pencil,
  RotateCcw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BulkRowItem, SelectedSpaceFolder } from "../../types";
import { contar } from "../../utils/carga-masiva.utils/contar";
import { toFolderUrl } from "../../utils/folder-navigation.utils";

interface Props {
  rows: BulkRowItem[];
  folder: SelectedSpaceFolder | null;
  onCorregir: () => void;
  onReintentar: () => void;
  onOtroLote: () => void;
}

const ORDEN = { error: 0, uploading: 1, pending: 1, success: 2 } as const;

/** Cierre del lote: qué se registró, qué falló y qué hacer después. */
export function CargaMasivaResultado({
  rows,
  folder,
  onCorregir,
  onReintentar,
  onOtroLote,
}: Props) {
  const cuantos = (status: BulkRowItem["status"]) =>
    rows.filter((r) => r.status === status).length;
  const registrados = cuantos("success");
  const fallidos = cuantos("error");
  const pendientes = cuantos("pending");
  const completo = fallidos === 0 && pendientes === 0;
  const sinSincronizar = rows.filter(
    (r) => r.createdDocumento?.alfrescoSyncPendiente,
  ).length;
  // Primero lo que necesita atención.
  const ordenadas = [...rows].sort((a, b) => ORDEN[a.status] - ORDEN[b.status]);
  const Icono = completo ? CheckCircle2 : AlertCircle;

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div
        role="status"
        className={cn(
          "flex items-start gap-2.5 border-b border-border/70 px-4 py-3",
          completo ? "bg-emerald-500/8" : "bg-amber-500/8",
        )}
      >
        <Icono
          className={cn(
            "mt-0.5 size-5 shrink-0",
            completo
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-amber-600 dark:text-amber-400",
          )}
        />
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight">
            {completo ? "Lote registrado" : "El lote no está completo"}
          </h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            {[
              contar(registrados, "registrado"),
              fallidos > 0 && `${fallidos} con error`,
              pendientes > 0 && `${pendientes} sin registrar`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {sinSincronizar > 0 && (
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Alfresco no recibió los metadatos de {" "}
              {contar(sinSincronizar, "documento")}.
              Reintenta desde la lista de documentos.
            </p>
          )}
        </div>
      </div>

      <ul className="divide-y divide-border/60">
        {ordenadas.map((row) => (
          <li key={row.id} className="flex items-start gap-2.5 px-4 py-2">
            {row.status === "success" ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : row.status === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            ) : (
              <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium break-words">{row.titulo}</p>
              <p
                className={cn(
                  "text-[11px] break-words",
                  row.status === "error"
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {row.status === "error"
                  ? (row.errorMessage ?? "No se pudo registrar.")
                  : row.status === "success"
                    ? row.file.name
                    : "Sin registrar"}
              </p>
            </div>
            {row.createdDocumento?.codigo && (
              <span className="shrink-0 font-mono text-[11px]">
                {row.createdDocumento.codigo}
              </span>
            )}
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 z-30 mt-auto flex flex-wrap justify-end gap-2 rounded-b-xl border-t bg-card border-border/70 px-4 py-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={onOtroLote}
        >
          <FilePlus2 className="size-3.5" />
          Cargar otro lote
        </Button>
        {folder && registrados > 0 && (
          <Button
            asChild
            variant={completo ? "default" : "outline"}
            size="sm"
            className="h-8 text-xs"
          >
            <Link to={toFolderUrl(folder.folderId)}>
              <FolderOpen className="size-3.5" />
              Ver en la carpeta
            </Link>
          </Button>
        )}
        {!completo && (
          <Button
            type="button"
            variant={fallidos > 0 ? "outline" : "default"}
            size="sm"
            className="h-8 text-xs"
            onClick={onCorregir}
          >
            <Pencil className="size-3.5" />
            Revisar pendientes
          </Button>
        )}
        {fallidos > 0 && (
          <Button
            type="button"
            size="sm"
            className="h-8 text-xs"
            onClick={onReintentar}
          >
            <RotateCcw className="size-3.5" />
            Reintentar fallidos ({fallidos})
          </Button>
        )}
      </div>
    </div>
  );
}
