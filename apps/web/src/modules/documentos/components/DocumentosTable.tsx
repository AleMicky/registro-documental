import {
  Download,
  Eye,
  FileText,
  FileUp,
  FolderInput,
  History,
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
  User,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMetadatosCamposQuery } from "@/modules/catalogos";
import type { PaginationMeta } from "@/types/pagination.types";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "../schemas/documento.schema";
import type { Documento } from "../types/documento.types";
import { getFileTypeVisual } from "../utils/file.utils";
import { formatMetadatoValue } from "../utils/metadatos.utils";

interface DocumentosTableProps {
  items: Documento[];
  meta?: PaginationMeta;
  isLoading?: boolean;
  errorMessage?: string | null;
  onPageChange?: (page: number) => void;
  downloadingId: string | null;
  isDeleting: boolean;
  onPreview: (documento: Documento) => void;
  onEditFicha: (documento: Documento) => void;
  onMove: (documento: Documento) => void;
  onDownload: (documento: Documento) => void;
  onBatchDownload: (documentos: Documento[]) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}

export function DocumentosTable({
  items,
  meta,
  isLoading = false,
  errorMessage,
  onPageChange,
  downloadingId,
  isDeleting,
  onPreview,
  onEditFicha,
  onMove,
  onDownload,
  onBatchDownload,
  onUploadVersion,
  onViewVersions,
  onDelete,
}: DocumentosTableProps) {
  const metadatosCamposQuery = useMetadatosCamposQuery({ soloActivos: true });
  const visibleMetaCampos = useMemo(
    () => (metadatosCamposQuery.data ?? []).filter((c) => c.visibleEnTabla),
    [metadatosCamposQuery.data],
  );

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
          [doc.area, doc.tipoDocumental, doc.confidencialidad]
            .filter(Boolean)
            .join(" "),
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
          const dynamicPills =
            doc.metadatos && visibleMetaCampos.length > 0
              ? visibleMetaCampos
                  .filter((campo) => {
                    const val = doc.metadatos?.[campo.clave];
                    return val !== undefined && val !== null && val !== "";
                  })
                  .slice(0, 3)
              : [];

          return (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1">
                {doc.area && (
                  <Badge
                    variant="outline"
                    className="h-5 max-w-[125px] truncate px-1.5 text-[10px] font-normal"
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
                {!doc.area && !doc.tipoDocumental && !doc.confidencialidad && (
                  <span className="text-[11px] text-muted-foreground">—</span>
                )}
              </div>

              {dynamicPills.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {dynamicPills.map((campo) => (
                    <Badge
                      key={campo.id}
                      variant="secondary"
                      className="h-4.5 max-w-[160px] truncate px-1.5 text-[10px] font-normal"
                    >
                      <span className="text-muted-foreground">
                        {campo.etiqueta}:
                      </span>{" "}
                      {formatMetadatoValue(doc.metadatos?.[campo.clave], campo)}
                    </Badge>
                  ))}
                </div>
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
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "w-[124px] text-right",
        },
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => {
          const doc = row.original;
          const isDownloading = downloadingId === doc.id;

          return (
            <div
              className="inline-flex items-center justify-end gap-0.5"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Vista previa"
                aria-label="Vista previa"
                onClick={() => onPreview(doc)}
              >
                <Eye className="size-3.5" />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Editar ficha"
                aria-label="Editar ficha"
                onClick={() => onEditFicha(doc)}
              >
                <Pencil className="size-3.5" />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Descargar"
                aria-label="Descargar"
                disabled={isDownloading}
                onClick={() => onDownload(doc)}
              >
                {isDownloading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground hover:text-foreground"
                    aria-label="Más acciones"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => onEditFicha(doc)}>
                    <Pencil className="mr-2 size-3.5" />
                    Editar ficha
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onMove(doc)}>
                    <FolderInput className="mr-2 size-3.5" />
                    Mover documento
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onUploadVersion(doc)}>
                    <FileUp className="mr-2 size-3.5" />
                    Subir nueva versión
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onViewVersions(doc)}>
                    <History className="mr-2 size-3.5" />
                    Historial de versiones
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={isDeleting}
                    className="text-destructive focus:text-destructive"
                    onClick={() => onDelete(doc)}
                  >
                    <Trash2 className="mr-2 size-3.5" />
                    Eliminar documento
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [
      downloadingId,
      isDeleting,
      onDelete,
      onDownload,
      onEditFicha,
      onMove,
      onPreview,
      onUploadVersion,
      onViewVersions,
      visibleMetaCampos,
    ],
  );

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      isLoading={isLoading}
      skeletonRows={8}
      errorMessage={errorMessage}
      enableRowSelection
      tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
      onRowClick={onPreview}
      serverPagination={
        meta && onPageChange ? { meta, onPageChange } : undefined
      }
      selectionActions={(selectedRows, clearSelection) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-6 gap-1 px-2 text-xs"
          onClick={() => {
            onBatchDownload(selectedRows);
            clearSelection();
          }}
        >
          <Download className="size-3" />
          Descargar ({selectedRows.length})
        </Button>
      )}
      emptyState={
        <EmptyState
          icon={<FileText className="size-9" />}
          title="No se encontraron documentos"
          description="Sube un archivo para registrarlo en PostgreSQL y almacenarlo en Alfresco."
        />
      }
    />
  );
}
