import type { Documento } from "@/modules/documentos/types/documento.types";
import {
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  FileUp,
  FolderInput,
  History,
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
import type { FolderDocumentItem } from "@/modules/documentos/types";

export function buildFolderDocumentosActionsColumn({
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
}: {
  onView: (item: FolderDocumentItem) => void;
  canModify: boolean;
  readOnlyReason: string | undefined;
  onCatalogar: (item: FolderDocumentItem) => void;
  onEditFicha: (documento: Documento) => void;
  downloadingId: string | null;
  onDownload: (documento: Documento) => void;
  onMove: (documento: Documento) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  isDeleting: boolean;
  onDelete: (documento: Documento) => void;
}): DataTableColumnDef<FolderDocumentItem> {
  return {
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
  };
}
