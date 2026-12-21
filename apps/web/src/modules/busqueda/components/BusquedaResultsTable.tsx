import {
  Download,
  ExternalLink,
  Eye,
  FileSearch,
  FileText,
  Folder,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useMemo } from "react";
import {
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  StatusBadge,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import {
  type Documento,
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
  type SearchDocumentItem,
} from "@/modules/documentos";

interface BusquedaResultsTableProps {
  items: SearchDocumentItem[];
  isLoading: boolean;
  isFetching: boolean;
  errorMessage: string | null;
  usedFullText: boolean;
  downloadingId: string | null;
  onPreview: (item: SearchDocumentItem) => void;
  onDownload: (doc: Documento) => void;
  onBatchDownload: (docs: Documento[]) => void;
  onResetFilters: () => void;
}

export function BusquedaResultsTable({
  items,
  isLoading,
  isFetching,
  errorMessage,
  usedFullText,
  downloadingId,
  onPreview,
  onDownload,
  onBatchDownload,
  onResetFilters,
}: BusquedaResultsTableProps) {
  const columns = useMemo<DataTableColumnDef<SearchDocumentItem>[]>(
    () => [
      {
        id: "documento",
        accessorFn: (item) =>
          [
            item.documento?.titulo,
            item.documento?.codigo,
            item.nombreArchivo,
            item.alfrescoPath,
          ]
            .filter(Boolean)
            .join(" "),
        meta: {
          label: "Documento",
          cellClassName: "max-w-[380px] whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          const title = doc ? doc.titulo : item.nombreArchivo;

          return (
            <div className="flex min-w-0 items-start gap-2">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded border border-border/60 bg-muted/40 text-muted-foreground">
                <FileText className="size-3.5" />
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
                      className="max-w-[170px] truncate"
                      title={item.nombreArchivo}
                    >
                      {item.nombreArchivo}
                    </span>
                  )}
                  <span className="tabular-nums">
                    {formatBytes(item.tamanoBytes)}
                  </span>
                  {item.alfrescoPath && (
                    <span
                      className="inline-flex max-w-[180px] items-center gap-0.5 truncate font-mono text-[10px] text-muted-foreground/80"
                      title={item.alfrescoPath}
                    >
                      <Folder className="size-2.5 shrink-0" />
                      <span className="truncate">{item.alfrescoPath}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "ficha",
        accessorFn: (item) =>
          item.documento
            ? [
                item.documento.area,
                item.documento.tipoDocumental,
                item.documento.confidencialidad,
              ]
                .filter(Boolean)
                .join(" ")
            : "Sin ficha",
        meta: {
          label: "Ficha",
          cellClassName: "max-w-[230px] whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ficha" />
        ),
        cell: ({ row }) => {
          const doc = row.original.documento;
          return doc ? (
            <div className="flex flex-wrap items-center gap-1">
              {doc.area && (
                <Badge
                  variant="outline"
                  className="h-5 max-w-[120px] truncate px-1.5 text-[10px] font-normal"
                  title={doc.area}
                >
                  {doc.area}
                </Badge>
              )}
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
            </div>
          ) : (
            <span className="text-[11px] text-muted-foreground/70">
              Sin ficha
            </span>
          );
        },
      },
      {
        accessorKey: "source",
        meta: {
          label: "Origen",
          className: "w-[124px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Origen" />
        ),
        cell: ({ row }) =>
          row.original.source === "fulltext" ? (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-sky-500/25 bg-sky-500/10 px-1.5 text-[10px] font-medium text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300"
            >
              <Sparkles className="size-2.5" />
              Full-Text / OCR
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="h-5 px-1.5 text-[10px] font-normal text-muted-foreground"
            >
              Metadatos
            </Badge>
          ),
      },
      {
        id: "estado",
        accessorFn: (item) => item.documento?.estado ?? "",
        meta: {
          label: "Estado",
          className: "w-[105px]",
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
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "w-[104px] text-right",
        },
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          const isDownloading = Boolean(doc && downloadingId === doc.id);

          return (
            <div
              className="inline-flex items-center justify-end gap-0.5"
              onClick={(event) => event.stopPropagation()}
            >
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Vista previa"
                aria-label="Vista previa"
                onClick={() => onPreview(item)}
              >
                <Eye className="size-3.5" />
              </Button>

              {doc && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7 text-muted-foreground hover:text-foreground"
                  title="Descargar documento"
                  aria-label="Descargar documento"
                  disabled={isDownloading}
                  onClick={() => onDownload(doc)}
                >
                  {isDownloading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                </Button>
              )}

              <Button
                asChild
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Abrir en Share"
              >
                <a
                  href={item.shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir en Share"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            </div>
          );
        },
      },
    ],
    [downloadingId, onDownload, onPreview],
  );

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(item) => item.alfrescoNodeId}
      isLoading={isLoading}
      skeletonRows={7}
      errorMessage={errorMessage}
      searchable
      searchPlaceholder="Refinar en resultados..."
      searchClassName="sm:w-56 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
      enableRowSelection
      initialPageSize={15}
      pageSizeOptions={[10, 15, 25, 50]}
      tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
      onRowClick={onPreview}
      toolbarLeft={
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {isFetching && !isLoading ? (
            <span className="inline-flex items-center gap-1.5 text-primary">
              <Loader2 className="size-3 animate-spin" />
              Buscando...
            </span>
          ) : (
            <span className="tabular-nums">
              <span className="font-medium text-foreground">
                {items.length}
              </span>{" "}
              resultado(s)
              {usedFullText && (
                <span className="ml-1.5 inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
                  · <Sparkles className="size-3" /> Full-Text / OCR
                </span>
              )}
            </span>
          )}
        </div>
      }
      selectionActions={(selectedRows, clearSelection) => {
        const downloadable = selectedRows
          .map((row) => row.documento)
          .filter((doc): doc is Documento => Boolean(doc));

        if (downloadable.length === 0) return null;

        return (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-6 gap-1 px-2 text-xs"
            onClick={() => {
              onBatchDownload(downloadable);
              clearSelection();
            }}
          >
            <Download className="size-3" />
            Descargar ({downloadable.length})
          </Button>
        );
      }}
      emptyState={
        <EmptyState
          icon={<FileSearch className="size-9" />}
          title="Sin coincidencias"
          description="Prueba con otras palabras clave o amplía los filtros seleccionados."
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={onResetFilters}
            >
              <RotateCcw className="mr-1.5 size-3.5" />
              Limpiar filtros
            </Button>
          }
        />
      }
    />
  );
}
