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
import type { Documento } from "@/modules/documentos/types";
import { getFileTypeVisual } from "@/modules/documentos/utils/file.utils";
import { type DocumentosTableProps } from "@/modules/documentos/components/documentos-table/DocumentosTableProps";
import { useDocumentosTableState } from "@/modules/documentos/hooks/documentos-table/useDocumentosTableState";
import { buildDocumentosActionsColumn } from "@/modules/documentos/hooks/documentos-table/buildDocumentosActionsColumn";

export function useDocumentosTableActions(
  {
    downloadingId,
    isDeleting,
    onPreview,
    onEditFicha,
    onMove,
    onDownload,
    onUploadVersion,
    onViewVersions,
    onOpenFlujo,
    onDelete,
  }: DocumentosTableProps,
  m0: ReturnType<typeof useDocumentosTableState>,
) {
  const { puedeDescargar } = m0;
  const columns = useMemo<DataTableColumnDef<Documento>[]>(
    () => [
      {
        accessorKey: "titulo",
        meta: {
          label: "Documento",
          cellClassName: "max-w-[360px] whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const doc = row.original;
          const visual = getFileTypeVisual(doc.nombreArchivo, doc.mimeType);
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
                    title={doc.titulo}
                  >
                    {doc.titulo}
                  </span>
                  <Badge
                    variant="outline"
                    className="h-4 shrink-0 px-1 font-mono text-[10px] text-muted-foreground"
                  >
                    v{doc.versionLabel}
                  </Badge>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                  {doc.codigo && (
                    <span className="font-mono text-[10px] text-foreground/80">
                      {doc.codigo}
                    </span>
                  )}
                  <span
                    className="max-w-[190px] truncate"
                    title={doc.nombreArchivo}
                  >
                    {doc.nombreArchivo}
                  </span>
                  <span className="tabular-nums">
                    {formatBytes(doc.tamanoBytes)}
                  </span>
                  {doc.expediente && (
                    <Badge
                      variant="secondary"
                      className="h-4 px-1 font-mono text-[9px] font-normal"
                      title={doc.expediente.titulo}
                    >
                      {doc.expediente.codigo}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "ficha",
        accessorFn: (doc) =>
          [doc.tipoDocumental, doc.confidencialidad].filter(Boolean).join(" "),
        meta: {
          label: "Clasificación",
          className: "hidden md:table-cell",
          cellClassName: "max-w-[270px] whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Clasificación" />
        ),
        cell: ({ row }) => {
          const doc = row.original;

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
        },
      },
      {
        accessorKey: "creadoPor",
        meta: {
          label: "Registrado por",
          className: "hidden lg:table-cell",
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
        accessorKey: "estado",
        meta: {
          label: "Estado",
          className: "w-[96px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <div className="[&_[data-slot=badge]]:h-5 [&_[data-slot=badge]]:px-1.5 [&_[data-slot=badge]]:text-[10px]">
            <StatusBadge
              value={row.original.estado}
              labels={DOCUMENTO_ESTADO_LABELS}
              variants={DOCUMENTO_ESTADO_VARIANTS}
            />
          </div>
        ),
      },
      buildDocumentosActionsColumn({
        downloadingId,
        onPreview,
        onEditFicha,
        puedeDescargar,
        onDownload,
        onMove,
        onUploadVersion,
        onViewVersions,
        onOpenFlujo,
        isDeleting,
        onDelete,
      }),
    ],
    [
      downloadingId,
      isDeleting,
      onDelete,
      onDownload,
      puedeDescargar,
      onEditFicha,
      onMove,
      onPreview,
      onUploadVersion,
      onViewVersions,
      onOpenFlujo,
    ],
  );

  return { columns };
}
