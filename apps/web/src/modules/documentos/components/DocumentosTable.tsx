import {
  Download,
  FileText,
  FileUp,
  History,
  Loader2,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBytes } from "@/lib/format";
import {
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "../schemas/documento.schema";
import type { Documento } from "../types/documento.types";

interface DocumentosTableProps {
  items: Documento[];
  downloadingId: string | null;
  isDeleting: boolean;
  onDownload: (documento: Documento) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}

export function DocumentosTable({
  items,
  downloadingId,
  isDeleting,
  onDownload,
  onUploadVersion,
  onViewVersions,
  onDelete,
}: DocumentosTableProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <FileText className="mb-3 size-10 text-muted-foreground/50" />
        <p className="text-sm font-medium text-foreground">
          No se encontraron documentos
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Sube un archivo para registrarlo en la base de datos y guardarlo en
          Alfresco.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Documento</TableHead>
            <TableHead className="hidden md:table-cell">Expediente</TableHead>
            <TableHead className="hidden sm:table-cell">Tipo</TableHead>
            <TableHead>Versión</TableHead>
            <TableHead className="hidden lg:table-cell">Tamaño</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((doc) => (
            <TableRow key={doc.id}>
              <TableCell>
                <div className="font-medium text-foreground">{doc.titulo}</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {doc.codigo && (
                    <span className="font-mono">{doc.codigo}</span>
                  )}
                  <span className="max-w-[240px] truncate">
                    {doc.nombreArchivo}
                  </span>
                </div>
              </TableCell>
              <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                {doc.expediente ? (
                  <span className="font-mono">{doc.expediente.codigo}</span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="hidden text-xs sm:table-cell">
                {doc.tipoDocumental ?? "—"}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="font-mono text-xs">
                  v{doc.versionLabel}
                </Badge>
              </TableCell>
              <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                {formatBytes(doc.tamanoBytes)}
              </TableCell>
              <TableCell>
                <Badge variant={DOCUMENTO_ESTADO_VARIANTS[doc.estado]}>
                  {DOCUMENTO_ESTADO_LABELS[doc.estado]}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDownload(doc)}
                    disabled={downloadingId === doc.id}
                    title="Descargar desde Alfresco"
                  >
                    {downloadingId === doc.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Download className="size-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onUploadVersion(doc)}
                    title="Subir nueva versión"
                  >
                    <FileUp className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onViewVersions(doc)}
                    title="Historial de versiones"
                  >
                    <History className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(doc)}
                    disabled={isDeleting}
                    title="Eliminar documento"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
