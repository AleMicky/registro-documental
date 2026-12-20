import {
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/format";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "../schemas/documento.schema";
import type { Documento, FolderDocumentItem } from "../types/documento.types";

interface FolderDocumentosTableProps {
  items: FolderDocumentItem[];
  isLoading: boolean;
  errorMessage?: string | null;
  viewingNodeId: string | null;
  downloadingId: string | null;
  isDeleting: boolean;
  onView: (item: FolderDocumentItem) => void;
  onDownload: (documento: Documento) => void;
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
  viewingNodeId,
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
  const sinFichaCount = items.filter((item) => !item.hasFicha).length;

  const columns = useMemo<DataTableColumnDef<FolderDocumentItem>[]>(
    () => [
      {
        id: "documento",
        accessorFn: (item) =>
          [item.documento?.titulo, item.documento?.codigo, item.nombreArchivo]
            .filter(Boolean)
            .join(" "),
        meta: { label: "Documento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          return (
            <div>
              <div className="font-medium text-foreground">
                {doc ? doc.titulo : item.nombreArchivo}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {doc?.codigo && (
                  <span className="font-mono">{doc.codigo}</span>
                )}
                <span className="max-w-[220px] truncate">
                  {item.nombreArchivo}
                </span>
                <Badge
                  variant="outline"
                  className="h-5 font-mono text-[10px]"
                >
                  v{item.versionLabel}
                </Badge>
                <span>{formatBytes(item.tamanoBytes)}</span>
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
                item.documento.area,
                item.documento.tipoDocumental,
                item.documento.confidencialidad,
              ]
                .filter(Boolean)
                .join(" ")
            : "Sin ficha",
        meta: { label: "Ficha" },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Ficha (Área / Tipo / Confidencialidad)"
          />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          if (item.hasFicha && doc) {
            return (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Badge variant="outline" className="font-normal">
                  Área: {doc.area ?? "—"}
                </Badge>
                <Badge variant="outline" className="font-normal">
                  Tipo: {doc.tipoDocumental ?? "—"}
                </Badge>
                {doc.confidencialidad ? (
                  <Badge
                    variant={
                      DOCUMENTO_CONFIDENCIALIDAD_VARIANTS[doc.confidencialidad]
                    }
                  >
                    {DOCUMENTO_CONFIDENCIALIDAD_LABELS[doc.confidencialidad]}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="font-normal text-muted-foreground"
                  >
                    Confidencialidad: —
                  </Badge>
                )}
              </div>
            );
          }

          return (
            <Badge
              variant="outline"
              className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            >
              Sin ficha
            </Badge>
          );
        },
      },
      {
        id: "estado",
        accessorFn: (item) => item.documento?.estado ?? "",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => {
          const doc = row.original.documento;
          return doc ? (
            <StatusBadge
              value={doc.estado}
              labels={DOCUMENTO_ESTADO_LABELS}
              variants={DOCUMENTO_ESTADO_VARIANTS}
            />
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          );
        },
      },
      {
        id: "creadoPor",
        accessorFn: (item) => item.documento?.creadoPor ?? "",
        meta: {
          label: "Registrado por",
          className: "hidden md:table-cell",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registrado por" />
        ),
        cell: ({ row }) => {
          const doc = row.original.documento;
          return doc ? (
            <div className="inline-flex items-center gap-1.5 text-foreground">
              <User className="size-3.5 text-muted-foreground" />
              <span>{doc.creadoPor}</span>
            </div>
          ) : (
            <span>—</span>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const item = row.original;
          const doc = item.documento;
          const isViewing = viewingNodeId === item.alfrescoNodeId;

          return (
            <div className="inline-flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                disabled={isViewing}
                onClick={() => onView(item)}
              >
                {isViewing ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Eye className="mr-1.5 size-3.5" />
                )}
                Ver
              </Button>

              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
              >
                <a
                  href={item.shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-1.5 size-3.5" />
                  Share
                </a>
              </Button>

              {!doc && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-8 px-2.5 text-xs"
                  onClick={() => onCatalogar(item)}
                >
                  <FilePlus2 className="mr-1.5 size-3.5" />
                  Crear ficha
                </Button>
              )}

              {doc && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Más acciones"
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEditFicha(doc)}>
                      <Pencil className="mr-2 size-4" />
                      Editar ficha
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onMove(doc)}>
                      <FolderInput className="mr-2 size-4" />
                      Mover documento
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={downloadingId === doc.id}
                      onClick={() => onDownload(doc)}
                    >
                      <Download className="mr-2 size-4" />
                      Descargar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onUploadVersion(doc)}>
                      <FileUp className="mr-2 size-4" />
                      Subir nueva versión
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onViewVersions(doc)}>
                      <History className="mr-2 size-4" />
                      Historial de versiones
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={isDeleting}
                      className="text-destructive focus:text-destructive"
                      onClick={() => onDelete(doc)}
                    >
                      <Trash2 className="mr-2 size-4" />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          );
        },
      },
    ],
    [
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
      viewingNodeId,
    ],
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">
              Documentos en esta carpeta
            </CardTitle>
            <CardDescription>
              {isLoading
                ? "Consultando archivos en Alfresco y sus fichas..."
                : `${items.length} archivo(s) encontrado(s)${
                    sinFichaCount > 0 ? ` · ${sinFichaCount} sin ficha` : ""
                  }`}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <DataTable
          columns={columns}
          data={items}
          getRowId={(item) => item.alfrescoNodeId}
          isLoading={isLoading}
          skeletonRows={4}
          errorMessage={errorMessage}
          searchable
          searchPlaceholder="Filtrar archivos en esta carpeta..."
          enableRowSelection
          emptyState={
            <EmptyState
              icon={<FileText className="size-10" />}
              title="Carpeta sin documentos"
              description="Aún no hay archivos cargados en esta carpeta de Alfresco."
            />
          }
        />
      </CardContent>
    </Card>
  );
}
