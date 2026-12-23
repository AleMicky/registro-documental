import {
  Download,
  Eye,
  FileUp,
  FolderInput,
  GitBranch,
  History,
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { type DataTableColumnDef } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Documento } from "@/modules/documentos/types";

export function buildDocumentosActionsColumn({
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
}: {
  downloadingId: string | null;
  onPreview: (documento: Documento) => void;
  onEditFicha: (documento: Documento) => void;
  puedeDescargar: boolean;
  onDownload: (documento: Documento) => void;
  onMove: (documento: Documento) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onOpenFlujo: ((documento: Documento) => void) | undefined;
  isDeleting: boolean;
  onDelete: (documento: Documento) => void;
}): DataTableColumnDef<Documento> {
  return {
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

          {puedeDescargar && (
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
          )}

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
              {onOpenFlujo && (
                <DropdownMenuItem onClick={() => onOpenFlujo(doc)}>
                  <GitBranch className="mr-2 size-3.5" />
                  Flujo y revisiones
                </DropdownMenuItem>
              )}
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
  };
}
