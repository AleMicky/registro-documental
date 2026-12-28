import { ConfidencialidadBadge } from "@/modules/documentos/components/ConfidencialidadBadge";
import { EstadoDocumentoBadge } from "@/modules/documentos/components/EstadoDocumentoBadge";
import {
  Download,
  ExternalLink,
  Eye,
  FilePen,
  FileText,
  Folder,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes, formatDate } from "@/lib/format";
import {
  type SearchDocumentItem,
} from "@/modules/documentos";
import { type BusquedaResultsTableProps } from "@/modules/busqueda/components/busqueda-results-table/BusquedaResultsTableProps";

export function useBusquedaResultsTableModel({
  tipos,
  returnTo,
  downloadingId,
  onPreview,
  onDownload,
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
                    className="h-4 shrink-0 px-1 font-mono text-[11px] text-muted-foreground"
                  >
                    v{item.versionLabel}
                  </Badge>
                  {item.source === "fulltext" && (
                    <span
                      className="shrink-0 text-sky-700 dark:text-sky-300"
                      title="Coincidencia de texto completo"
                    >
                      <Sparkles className="size-3" />
                      <span className="sr-only">
                        Coincidencia de texto completo
                      </span>
                    </span>
                  )}
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                  {doc?.codigo && (
                    <span className="font-mono text-[11px] text-foreground/80">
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
                  {item.modifiedAt && (
                    <span className="tabular-nums" title="Última modificación">
                      {formatDate(item.modifiedAt)}
                    </span>
                  )}
                  {item.alfrescoPath && (
                    <span
                      className="inline-flex max-w-[180px] items-center gap-0.5 truncate font-mono text-[11px] text-muted-foreground/80"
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
            ? [item.documento.tipoDocumental, item.documento.confidencialidad]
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
              {doc.tipoDocumental && (
                <Badge
                  variant="outline"
                  className="h-5 px-1.5 text-[11px] font-normal"
                >
                  {tipos.find((t) => t.value === doc.tipoDocumental)?.label ??
                    doc.tipoDocumental}
                </Badge>
              )}
              {doc.confidencialidad && (
                <ConfidencialidadBadge nivel={doc.confidencialidad} className="h-5 px-1.5 text-[11px]" />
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
            <div className="[&_[data-slot=badge]]:h-5 [&_[data-slot=badge]]:px-1.5 [&_[data-slot=badge]]:text-[11px]">
              <EstadoDocumentoBadge estado={doc.estado} />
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
          className: "w-[132px] text-right",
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

              {doc && (
                <Button
                  asChild
                  size="icon"
                  variant="ghost"
                  className="size-7 text-muted-foreground hover:text-foreground"
                  title="Abrir ficha"
                >
                  <Link
                    to={`/documentos/${doc.id}/editar`}
                    state={{ returnTo, documento: doc }}
                    aria-label="Abrir ficha"
                  >
                    <FilePen className="size-3.5" />
                  </Link>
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
    [downloadingId, onDownload, onPreview, returnTo, tipos],
  );

  return { columns };
}
