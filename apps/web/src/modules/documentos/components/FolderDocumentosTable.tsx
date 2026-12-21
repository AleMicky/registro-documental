import {
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  FileUp,
  FolderInput,
  History,
  MoreHorizontal,
  Pencil,
  Trash2,
  User,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  StatusBadge,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "../constants";
import type { Documento, FolderDocumentItem } from "../types";
import { getFileTypeVisual } from "../utils/file.utils";

type FichaFilterMode = "all" | "cataloged" | "uncataloged";

interface FolderDocumentosTableProps {
  items: FolderDocumentItem[];
  isLoading: boolean;
  errorMessage?: string | null;
  canModify?: boolean;
  readOnlyReason?: string;
  downloadingId: string | null;
  isDeleting: boolean;
  onView: (item: FolderDocumentItem) => void;
  onDownload: (documento: Documento) => void;
  onBatchDownload: (documentos: Documento[]) => void;
  onEditFicha: (documento: Documento) => void;
  onCatalogar: (item: FolderDocumentItem) => void;
  onMove: (documento: Documento) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}

export function FolderDocumentosTable({
  items,
  isLoading,
  errorMessage,
  canModify = true,
  readOnlyReason,
  downloadingId,
  isDeleting,
  onView,
  onDownload,
  onBatchDownload,
  onEditFicha,
  onCatalogar,
  onMove,
  onUploadVersion,
  onViewVersions,
  onDelete,
}: FolderDocumentosTableProps) {
  const [fichaFilter, setFichaFilter] = useState<FichaFilterMode>("all");

  const { conFichaCount, sinFichaCount, filteredItems } = useMemo(() => {
    let conFicha = 0;
    let sinFicha = 0;
    for (const item of items) {
      if (item.hasFicha) conFicha += 1;
      else sinFicha += 1;
    }

    const filtered =
      fichaFilter === "all"
        ? items
        : fichaFilter === "cataloged"
          ? items.filter((i) => i.hasFicha)
          : items.filter((i) => !i.hasFicha);

    return {
      conFichaCount: conFicha,
      sinFichaCount: sinFicha,
      filteredItems: filtered,
    };
  }, [fichaFilter, items]);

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
            ? [
                item.documento.tipoDocumental,
                item.documento.confidencialidad,
              ]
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
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "w-[130px] text-right",
        },
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;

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
                onClick={() => onView(item)}
              >
                <Eye className="size-3.5" />
              </Button>

              {!doc ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={!canModify}
                    title={
                      canModify
                        ? "Catalogar archivo"
                        : (readOnlyReason ?? "Carpeta de solo lectura")
                    }
                    className="h-7 gap-1 px-2 text-[11px]"
                    onClick={() => onCatalogar(item)}
                  >
                    <FilePlus2 className="size-3" />
                    Catalogar
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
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
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={!canModify}
                    className="size-7 text-muted-foreground hover:text-foreground"
                    title={
                      canModify
                        ? "Editar ficha"
                        : (readOnlyReason ?? "Carpeta de solo lectura")
                    }
                    aria-label="Editar ficha"
                    onClick={() => onEditFicha(doc)}
                  >
                    <Pencil className="size-3.5" />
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
                      <DropdownMenuItem
                        disabled={!canModify}
                        onClick={() => onEditFicha(doc)}
                      >
                        <Pencil className="mr-2 size-3.5" />
                        Editar ficha
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={downloadingId === doc.id}
                        onClick={() => onDownload(doc)}
                      >
                        <Download className="mr-2 size-3.5" />
                        Descargar archivo
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a
                          href={item.shareUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="mr-2 size-3.5" />
                          Abrir en Alfresco Share
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={!canModify}
                        onClick={() => onMove(doc)}
                      >
                        <FolderInput className="mr-2 size-3.5" />
                        Mover documento
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={!canModify}
                        onClick={() => onUploadVersion(doc)}
                      >
                        <FileUp className="mr-2 size-3.5" />
                        Subir nueva versión
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onViewVersions(doc)}>
                        <History className="mr-2 size-3.5" />
                        Historial de versiones
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={!canModify || isDeleting}
                        className="text-destructive focus:text-destructive"
                        onClick={() => onDelete(doc)}
                      >
                        <Trash2 className="mr-2 size-3.5" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          );
        },
      },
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

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <CardHeader className="flex flex-col gap-2 border-b border-border/70 bg-muted/20 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-xs font-semibold">
            Archivos en carpeta
          </CardTitle>
          {!isLoading && (
            <Badge
              variant="secondary"
              className="h-5 px-1.5 font-mono text-[10px] tabular-nums"
            >
              {items.length}
            </Badge>
          )}
          {!isLoading && sinFichaCount > 0 && (
            <Badge
              variant="outline"
              className="h-5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-800 tabular-nums dark:text-amber-300"
            >
              {sinFichaCount} sin ficha
            </Badge>
          )}
        </div>

        {!isLoading && sinFichaCount > 0 && conFichaCount > 0 && (
          <div className="inline-flex rounded-md border border-border/80 bg-background p-0.5 text-[11px]">
            {(
              [
                { key: "all", label: `Todos (${items.length})` },
                { key: "cataloged", label: `Con ficha (${conFichaCount})` },
                { key: "uncataloged", label: `Sin ficha (${sinFichaCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFichaFilter(opt.key)}
                className={cn(
                  "rounded px-2 py-0.5 font-medium transition-colors tabular-nums",
                  fichaFilter === opt.key
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="p-3">
        <DataTable
          columns={columns}
          data={filteredItems}
          getRowId={(item) => item.alfrescoNodeId}
          isLoading={isLoading}
          skeletonRows={5}
          errorMessage={errorMessage}
          searchable
          searchPlaceholder="Filtrar archivos..."
          searchClassName="sm:w-56 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
          enableRowSelection
          initialPageSize={15}
          pageSizeOptions={[10, 15, 25, 50]}
          tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
          onRowClick={onView}
          selectionActions={(selectedRows, clearSelection) => {
            const downloadable = selectedRows
              .map((row) => row.documento)
              .filter((doc): doc is Documento => Boolean(doc));

            if (downloadable.length === 0) return null;

            const skippedCount = selectedRows.length - downloadable.length;

            return (
              <div className="flex items-center gap-2">
                {skippedCount > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    ({skippedCount} sin ficha omitido
                    {skippedCount === 1 ? "" : "s"})
                  </span>
                )}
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
              </div>
            );
          }}
          emptyState={
            <EmptyState
              icon={<FileText className="size-9" />}
              title="Carpeta sin documentos"
              description="Aún no hay archivos cargados en esta carpeta de Alfresco."
            />
          }
        />
      </CardContent>
    </Card>
  );
}
