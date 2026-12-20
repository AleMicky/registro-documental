import {
  Download,
  Eye,
  FileText,
  FileUp,
  FolderInput,
  History,
  Pencil,
  Trash2,
} from "lucide-react";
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
import { useMetadatosCamposQuery } from "@/modules/catalogos";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDAD_VARIANTS,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADO_VARIANTS,
} from "../schemas/documento.schema";
import type { Documento } from "../types/documento.types";
import { formatMetadatoValue } from "../utils/metadatos.utils";

interface DocumentosTableProps {
  items: Documento[];
  downloadingId: string | null;
  isDeleting: boolean;
  onPreview: (documento: Documento) => void;
  onEditFicha: (documento: Documento) => void;
  onMove: (documento: Documento) => void;
  onDownload: (documento: Documento) => void;
  onUploadVersion: (documento: Documento) => void;
  onViewVersions: (documento: Documento) => void;
  onDelete: (documento: Documento) => void;
}

export function DocumentosTable({
  items,
  downloadingId,
  isDeleting,
  onPreview,
  onEditFicha,
  onMove,
  onDownload,
  onUploadVersion,
  onViewVersions,
  onDelete,
}: DocumentosTableProps) {
  const metadatosCamposQuery = useMetadatosCamposQuery({ soloActivos: true });
  const visibleMetaCampos = (metadatosCamposQuery.data ?? []).filter(
    (c) => c.visibleEnTabla,
  );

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
            <TableHead className="hidden md:table-cell">Ficha</TableHead>
            <TableHead className="hidden sm:table-cell">Registrado por</TableHead>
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
              <TableCell className="hidden md:table-cell">
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  {doc.area && (
                    <Badge variant="outline" className="font-normal">
                      {doc.area}
                    </Badge>
                  )}
                  {doc.tipoDocumental && (
                    <Badge variant="outline" className="font-normal">
                      {doc.tipoDocumental}
                    </Badge>
                  )}
                  {doc.confidencialidad && (
                    <Badge
                      variant={
                        DOCUMENTO_CONFIDENCIALIDAD_VARIANTS[
                          doc.confidencialidad
                        ]
                      }
                    >
                      {DOCUMENTO_CONFIDENCIALIDAD_LABELS[doc.confidencialidad]}
                    </Badge>
                  )}
                  {!doc.area && !doc.tipoDocumental && !doc.confidencialidad && (
                    <span className="text-muted-foreground">—</span>
                  )}
                </div>
                {doc.metadatos && visibleMetaCampos.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {visibleMetaCampos
                      .filter((campo) => {
                        const val = doc.metadatos?.[campo.clave];
                        return val !== undefined && val !== null && val !== "";
                      })
                      .slice(0, 3)
                      .map((campo) => (
                        <Badge
                          key={campo.id}
                          variant="secondary"
                          className="h-5 px-1.5 text-[10px] font-normal"
                        >
                          {campo.etiqueta}:{" "}
                          {formatMetadatoValue(
                            doc.metadatos?.[campo.clave],
                            campo,
                          )}
                        </Badge>
                      ))}
                  </div>
                )}
              </TableCell>
              <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                {doc.creadoPor}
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
                    label="Vista previa"
                    icon={<Eye className="size-4" />}
                    onClick={() => onPreview(doc)}
                  />
                  <ActionIconButton
                    label="Editar ficha"
                    icon={<Pencil className="size-4" />}
                    onClick={() => onEditFicha(doc)}
                  />
                  <ActionIconButton
                    label="Mover documento"
                    icon={<FolderInput className="size-4" />}
                    onClick={() => onMove(doc)}
                  />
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
