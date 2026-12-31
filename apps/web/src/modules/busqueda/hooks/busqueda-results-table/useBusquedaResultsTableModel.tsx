import { ConfidencialidadBadge } from "@/modules/documentos/components/ConfidencialidadBadge";
import { EstadoDocumentoBadge } from "@/modules/documentos/components/EstadoDocumentoBadge";
import {
  Download,
  Eye,
  FilePen,
  Loader2,
} from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  type SearchDocumentItem,
} from "@/modules/documentos";
import { DocumentoCell } from "@/modules/busqueda/components/busqueda-results-table/DocumentoCell";
import { CarpetaCell } from "@/modules/busqueda/components/busqueda-results-table/CarpetaCell";
import { type BusquedaResultsTableProps } from "@/modules/busqueda/components/busqueda-results-table/BusquedaResultsTableProps";

export function useBusquedaResultsTableModel({
  tipos,
  sitios,
  terminos,
  fragmentos,
  returnTo,
  downloadingId,
  abriendoId,
  onAbrirCarpeta,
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
          ]
            .filter(Boolean)
            .join(" "),
        meta: {
          label: "Documento",
          cellClassName: "min-w-[260px] max-w-[560px] whitespace-normal max-md:max-w-none max-md:min-w-0 max-md:flex-1",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => (
          <DocumentoCell
            item={row.original}
            terminos={terminos}
            fragmento={fragmentos?.[row.original.alfrescoNodeId]}
          />
        ),
      },
      {
        id: "carpeta",
        accessorFn: (item) => item.alfrescoPath ?? "",
        meta: {
          label: "Carpeta",
          cellClassName: "max-w-[240px] whitespace-normal max-md:w-full max-md:max-w-none max-md:pl-13!",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Carpeta" />
        ),
        cell: ({ row }) => (
          <CarpetaCell
            item={row.original}
            sitios={sitios}
            abriendo={abriendoId === row.original.alfrescoNodeId}
            onAbrir={onAbrirCarpeta}
          />
        ),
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
          cellClassName: "max-w-[230px] whitespace-normal max-md:pl-13!",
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
          className: "w-[105px] max-md:w-auto max-md:px-0!",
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
          className: "w-[104px] text-right max-md:ml-auto",
        },
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          const isDownloading = downloadingId === item.alfrescoNodeId;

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

              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Descargar documento"
                aria-label="Descargar documento"
                disabled={downloadingId !== null}
                onClick={() => onDownload(item)}
              >
                {isDownloading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
              </Button>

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
            </div>
          );
        },
      },
    ],
    [
      abriendoId,
      downloadingId,
      fragmentos,
      onAbrirCarpeta,
      onDownload,
      onPreview,
      returnTo,
      sitios,
      terminos,
      tipos,
    ],
  );

  return { columns };
}
