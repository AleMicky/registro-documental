import { User } from "lucide-react";
import { useMemo } from "react";
import {
  DataTableColumnHeader,
  StatusBadge,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "@/modules/documentos/constants";
import type { FolderDocumentItem } from "@/modules/documentos/types";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";
import { type FolderDocumentosTableProps } from "@/modules/documentos/components/folder-documentos-table/FolderDocumentosTable.types";
import { buildFolderDocumentosActionsColumn } from "@/modules/documentos/hooks/folder-documentos-table/buildFolderDocumentosActionsColumn";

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
          label: "Documento",
          cellClassName: "max-w-[340px] whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          const title = doc ? doc.titulo : item.nombreArchivo;
          const visual = getFileTypeVisual(item.nombreArchivo, item.mimeType);
          const Icon = visual.icon;

          return (
            <div className="flex min-w-0 items-start gap-2">
              <span
                className={cn(
                  "mt-0.5 flex size-6.5 shrink-0 items-center justify-center rounded-md border",
                  visual.containerClass,
                )}
                title={visual.extLabel}
              >
                <Icon className="size-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="truncate text-xs font-medium text-foreground"
                    title={title}
                  >
                    {title}
                  </span>
                  <Badge
                    variant="outline"
                    className="h-4 shrink-0 px-1 font-mono text-[10px] text-muted-foreground"
                  >
                    v{item.versionLabel}
                  </Badge>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                  {doc?.codigo && (
                    <span className="font-mono text-[10px] text-foreground/80">
                      {doc.codigo}
                    </span>
                  )}
                  {doc && (
                    <span
                      className="max-w-[180px] truncate"
                      title={item.nombreArchivo}
                    >
                      {item.nombreArchivo}
                    </span>
                  )}
                  <span className="tabular-nums">
                    {formatBytes(item.tamanoBytes)}
                  </span>
                </div>
              </div>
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
            : "Sin ficha",
        meta: {
          label: "Clasificación",
          cellClassName: "max-w-[240px] whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Clasificación" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          if (item.hasFicha && doc) {
            return (
              <div className="flex flex-wrap items-center gap-1">
                {doc.tipoDocumental && (
                  <Badge
                    variant="outline"
                    className="h-5 px-1.5 text-[10px] font-normal"
                  >
                    {doc.tipoDocumental}
                  </Badge>
                )}
                {doc.confidencialidad && (
                  <Badge
                    variant={
                      DOCUMENTO_CONFIDENCIALIDAD_VARIANTS[doc.confidencialidad]
                    }
                    className="h-5 px-1.5 text-[10px]"
                  >
                    {DOCUMENTO_CONFIDENCIALIDAD_LABELS[doc.confidencialidad]}
                  </Badge>
                )}
                {!doc.tipoDocumental && !doc.confidencialidad && (
                  <span className="text-[11px] text-muted-foreground">—</span>
                )}
              </div>
            );
          }

          return (
            <Badge
              variant="outline"
              className="h-5 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-800 dark:text-amber-300"
            >
              Sin ficha
            </Badge>
          );
        },
      },
      {
        id: "estado",
        accessorFn: (item) => item.documento?.estado ?? "",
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
            <div className="[&_[data-slot=badge]]:h-5 [&_[data-slot=badge]]:px-1.5 [&_[data-slot=badge]]:text-[10px]">
              <StatusBadge
                value={doc.estado}
                labels={DOCUMENTO_ESTADO_LABELS}
                variants={DOCUMENTO_ESTADO_VARIANTS}
              />
            </div>
          ) : (
            <span className="text-xs text-muted-foreground/60">—</span>
          );
        },
      },
      {
        id: "creadoPor",
        accessorFn: (item) => item.documento?.creadoPor ?? "",
        meta: {
          label: "Registrado por",
          className: "hidden xl:table-cell",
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
