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
import { useTiposDocumentalesQuery } from "@/modules/catalogos";
import { UbicacionCell } from "@/modules/documentos/components/documentos-table/UbicacionCell";
import type { Documento } from "@/modules/documentos/types";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";
import { type DocumentosTableProps } from "@/modules/documentos/components/documentos-table/DocumentosTableProps";
import { buildDocumentosActionsColumn } from "@/modules/documentos/hooks/documentos-table/buildDocumentosActionsColumn";
import { SyncPendienteAviso } from "@/modules/documentos/components/SyncPendienteAviso";

export function useDocumentosTableActions({
  downloadingId,
  isDeleting,
  onPreview,
  onEditFicha,
  onMove,
  onGoToFolder,
  onDownload,
  onUploadVersion,
  onViewVersions,
  onOpenFlujo,
  onDelete,
  abriendoId,
}: DocumentosTableProps) {
  const tipos = useTiposDocumentalesQuery(true).data;
  const columns = useMemo<DataTableColumnDef<Documento>[]>(
    () => [
      {
        accessorKey: "titulo",
        meta: {
          label: "Nombre",
          cellClassName: "w-full max-w-0",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => {
          const doc = row.original;
          const visual = getFileTypeVisual(doc.nombreArchivo, doc.mimeType);
          const Icon = visual.icon;

          return (
            <div className="flex min-w-0 items-center gap-3">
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
                  title={doc.titulo}
                >
                  {doc.titulo}
                </p>
                <p
                  className="truncate text-[11px] text-muted-foreground"
                  title={doc.nombreArchivo}
                >
                  {[
                    doc.codigo,
                    `v${doc.versionLabel}`,
                    formatBytes(doc.tamanoBytes),
                    doc.expediente?.codigo,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {doc.alfrescoSyncPendiente && (
                <SyncPendienteAviso documentoId={doc.id} />
              )}
            </div>
          );
        },
      },
      {
        id: "tipoDocumental",
        accessorFn: (doc) =>
          [doc.tipoDocumental, doc.confidencialidad].filter(Boolean).join(" "),
        meta: {
          label: "Clasificación",
          className: "hidden xl:table-cell",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Clasificación" />
        ),
        cell: ({ row }) => {
          const doc = row.original;

          return (
            <div className="flex items-center gap-1">
              {doc.tipoDocumental && (
                <Badge
                  variant="outline"
                  className="h-5 max-w-40 justify-start px-1.5 text-[11px] font-normal"
                  title={doc.tipoDocumental}
                >
                  <span className="truncate">
                    {tipos?.find((tipo) => tipo.codigo === doc.tipoDocumental)
                      ?.nombre ?? doc.tipoDocumental}
                  </span>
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
        },
      },
      {
        accessorKey: "estado",
        meta: {
          label: "Estado",
          className: "w-[96px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <div className="[&_[data-slot=badge]]:h-5 [&_[data-slot=badge]]:px-1.5 [&_[data-slot=badge]]:text-[11px]">
            <EstadoDocumentoBadge estado={row.original.estado} />
          </div>
        ),
      },
      {
        id: "ubicacion",
        // La API no ordena por ruta.
        enableSorting: false,
        meta: {
          label: "Ubicación",
          className: "hidden xl:table-cell",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ubicación" />
        ),
        cell: ({ row }) => (
          <UbicacionCell
            documento={row.original}
            isOpening={abriendoId === row.original.alfrescoNodeId}
            onGoToFolder={onGoToFolder}
          />
        ),
      },
      {
        accessorKey: "creadoPor",
        meta: {
          label: "Registrado por",
          className: "hidden 2xl:table-cell",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registrado por" />
        ),
        cell: ({ row }) => (
          <div className="inline-flex items-center gap-1 text-[11px] text-foreground/85">
            <User className="size-3 text-muted-foreground" />
            <span className="max-w-[120px] truncate">
              {row.original.creadoPor}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "createdAt",
        meta: {
          label: "Registrado",
          className: "hidden lg:table-cell",
          cellClassName: "text-[11px] text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registrado" />
        ),
        cell: ({ row }) => (
          <time
            dateTime={row.original.createdAt}
            title={formatDateTime(row.original.createdAt)}
          >
            {formatRelativeTime(row.original.createdAt)}
          </time>
        ),
      },
      buildDocumentosActionsColumn({
        downloadingId,
        onPreview,
        onEditFicha,
        onDownload,
        onMove,
        onGoToFolder,
        onUploadVersion,
        onViewVersions,
        onOpenFlujo,
        isDeleting,
        onDelete,
      }),
    ],
    [
      abriendoId,
      tipos,
      downloadingId,
      isDeleting,
      onDelete,
      onDownload,
      onEditFicha,
      onGoToFolder,
      onMove,
      onPreview,
      onUploadVersion,
      onViewVersions,
      onOpenFlujo,
    ],
  );

  return { columns };
}
