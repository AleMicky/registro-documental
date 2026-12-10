import { Download, FileText, FileUp, History, Trash2 } from "lucide-react";
import { ActionIconButton, EmptyState, StatusBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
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
      <EmptyState
        icon={<FileText className="size-10" />}
        title="No se encontraron documentos"
        description="Sube un archivo para registrarlo en la base de datos y guardarlo en Alfresco."
      />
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
                <StatusBadge
                  value={doc.estado}
                  labels={DOCUMENTO_ESTADO_LABELS}
                  variants={DOCUMENTO_ESTADO_VARIANTS}
                />
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex items-center gap-1">
                  <ActionIconButton
                    label="Descargar desde Alfresco"
                    icon={<Download className="size-4" />}
                    onClick={() => onDownload(doc)}
                    loading={downloadingId === doc.id}
                  />
                  <ActionIconButton
                    label="Subir nueva versión"
                    icon={<FileUp className="size-4" />}
                    onClick={() => onUploadVersion(doc)}
                  />
                  <ActionIconButton
                    label="Historial de versiones"
                    icon={<History className="size-4" />}
                    onClick={() => onViewVersions(doc)}
                  />
                  <ActionIconButton
                    label="Eliminar documento"
                    icon={<Trash2 className="size-4" />}
                    onClick={() => onDelete(doc)}
                    disabled={isDeleting}
                    destructive
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
