import { ConfidencialidadBadge } from "@/modules/documentos/components/ConfidencialidadBadge";
import { EstadoDocumentoBadge } from "@/modules/documentos/components/EstadoDocumentoBadge";
import { User } from "lucide-react";
import { useMemo } from "react";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { formatBytes, formatDateTime, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { FolderDocumentItem } from "@/modules/documentos/types";
import { arrastrarDocumento } from "@/modules/documentos/utils/arrastre-documento";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";
import { type FolderDocumentosTableProps } from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";
import { buildFolderDocumentosActionsColumn } from "@/modules/documentos/hooks/folder-documentos-table/buildFolderDocumentosActionsColumn";
import { SinFichaBadge } from "@/modules/documentos/components/SinFichaBadge";
import { SyncPendienteAviso } from "@/modules/documentos/components/SyncPendienteAviso";

export function useFolderDocumentosTableActions({
  canModify = true,
  readOnlyReason,
  downloadingId,
  isDeleting,
  onView,
  onDownload,
  onEditFicha,
  onCatalogar,
  onMove,
  onUploadVersion,
  onViewVersions,
  onDelete,
}: FolderDocumentosTableProps) {
  const columns = useMemo<DataTableColumnDef<FolderDocumentItem>[]>(
    () => [
      {
        id: "documento",
        accessorFn: (item) =>
          [item.documento?.titulo, item.documento?.codigo, item.nombreArchivo]
            .filter(Boolean)
            .join(" "),
        meta: {
          label: "Nombre",
          cellClassName: "w-full max-w-0",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          const title = doc ? doc.titulo : item.nombreArchivo;
          const visual = getFileTypeVisual(item.nombreArchivo, item.mimeType);
          const Icon = visual.icon;

          return (
            <div
              {...arrastrarDocumento(doc, canModify)}
              className="flex min-w-0 items-center gap-3"
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-md border",
                  visual.containerClass,
                )}
                title={visual.extLabel}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-[13px] font-medium text-foreground"
                  title={title}
                >
                  {title}
                </p>
                <p
                  className="truncate text-[11px] text-muted-foreground"
                  title={item.nombreArchivo}
                >
                  {[
                    doc?.codigo,
                    `v${item.versionLabel}`,
                    formatBytes(item.tamanoBytes),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {doc?.alfrescoSyncPendiente && (
                <SyncPendienteAviso documentoId={doc.id} />
              )}
            </div>
          );
        },
      },
      {
        id: "ficha",
        accessorFn: (item) =>
          item.hasFicha && item.documento
            ? [item.documento.tipoDocumental, item.documento.confidencialidad]
                .filter(Boolean)
                .join(" ")
            : "",
        meta: {
          label: "Clasificación",
          className: "hidden xl:table-cell",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Clasificación" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          if (item.hasFicha && doc) {
            return (
              <div className="flex items-center gap-1">
                {doc.tipoDocumental && (
                  <Badge
                    variant="outline"
                    className="h-5 px-1.5 text-[11px] font-normal"
                  >
                    {doc.tipoDocumental}
                  </Badge>
                )}
                {doc.confidencialidad && (
                  <ConfidencialidadBadge nivel={doc.confidencialidad} className="h-5 px-1.5 text-[11px]" />
                )}
                {!doc.tipoDocumental && !doc.confidencialidad && (
                  <span className="text-[11px] text-muted-foreground">—</span>
                )}
              </div>
            );
          }

          return (
            <span className="text-[11px] text-muted-foreground">—</span>
          );
        },
      },
      {
        id: "estado",
        accessorFn: (item) => item.documento?.estado ?? "Sin ficha",
        meta: {
          label: "Estado",
          className: "w-[96px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => {
          const doc = row.original.documento;
          return doc ? (
            <div className="[&_[data-slot=badge]]:h-5 [&_[data-slot=badge]]:px-1.5 [&_[data-slot=badge]]:text-[11px]">
              <EstadoDocumentoBadge estado={doc.estado} />
            </div>
          ) : (
            <SinFichaBadge />
          );
        },
      },
      {
        id: "creadoPor",
        accessorFn: (item) => item.documento?.creadoPor ?? "",
        meta: {
          label: "Registrado por",
          className: "hidden 2xl:table-cell",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registrado por" />
        ),
        cell: ({ row }) => {
          const doc = row.original.documento;
          return doc ? (
            <div className="inline-flex items-center gap-1 text-[11px] text-foreground/85">
              <User className="size-3 text-muted-foreground" />
              <span className="max-w-[120px] truncate">{doc.creadoPor}</span>
            </div>
          ) : (
            <span className="text-muted-foreground/60">—</span>
          );
        },
      },
      {
        id: "modifiedAt",
        accessorFn: (item) => item.modifiedAt ?? "",
        meta: {
          label: "Modificado",
          className: "hidden lg:table-cell",
          cellClassName: "text-[11px] text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Modificado" />
        ),
        cell: ({ row }) => {
          const { modifiedAt, modifiedBy } = row.original;
          return modifiedAt ? (
            <time
              dateTime={modifiedAt}
              title={[formatDateTime(modifiedAt), modifiedBy]
                .filter(Boolean)
                .join(" · ")}
            >
              {formatRelativeTime(modifiedAt)}
            </time>
          ) : (
            "—"
          );
        },
      },
      buildFolderDocumentosActionsColumn({
        onView,
        canModify,
        readOnlyReason,
        onCatalogar,
        onEditFicha,
        downloadingId,
        onDownload,
        onMove,
        onUploadVersion,
        onViewVersions,
        isDeleting,
        onDelete,
      }),
    ],
    [
      canModify,
      downloadingId,
      isDeleting,
      onCatalogar,
      onDelete,
      onDownload,
      onEditFicha,
      onMove,
      onUploadVersion,
      onView,
      onViewVersions,
      readOnlyReason,
    ],
  );

  return { columns };
}
