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
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  StatusBadge,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";
import { useMetadatosCamposQuery } from "@/modules/catalogos";
import type { PaginationMeta } from "@/types/pagination.types";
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
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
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
  meta,
  onPageChange,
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
  const visibleMetaCampos = useMemo(
    () => (metadatosCamposQuery.data ?? []).filter((c) => c.visibleEnTabla),
    [metadatosCamposQuery.data],
  );

  const columns = useMemo<DataTableColumnDef<Documento>[]>(
    () => [
      {
        accessorKey: "titulo",
        meta: { label: "Documento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div>
              <div className="font-medium text-foreground">{doc.titulo}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {doc.codigo && <span className="font-mono">{doc.codigo}</span>}
                <span className="max-w-[240px] truncate">
                  {doc.nombreArchivo}
                </span>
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
          label: "Ficha",
          className: "hidden md:table-cell",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ficha" />
        ),
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div>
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
                      DOCUMENTO_CONFIDENCIALIDAD_VARIANTS[doc.confidencialidad]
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
            </div>
          );
        },
      },
      {
        accessorKey: "creadoPor",
        meta: {
          label: "Registrado por",
          className: "hidden sm:table-cell",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Registrado por" />
        ),
        cell: ({ row }) => row.original.creadoPor,
      },
      {
        accessorKey: "versionLabel",
        meta: { label: "Versión" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Versión" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-xs">
            v{row.original.versionLabel}
          </Badge>
        ),
      },
      {
        accessorKey: "tamanoBytes",
        meta: {
          label: "Tamaño",
          className: "hidden lg:table-cell",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tamaño" />
        ),
        cell: ({ row }) => formatBytes(row.original.tamanoBytes),
      },
      {
        accessorKey: "estado",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <StatusBadge
            value={row.original.estado}
            labels={DOCUMENTO_ESTADO_LABELS}
            variants={DOCUMENTO_ESTADO_VARIANTS}
          />
        ),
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
          const doc = row.original;
          return (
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
      enableRowSelection
      serverPagination={
        meta && onPageChange ? { meta, onPageChange } : undefined
      }
      emptyState={
        <EmptyState
          icon={<FileText className="size-10" />}
          title="No se encontraron documentos"
          description="Sube un archivo para registrarlo en la base de datos y guardarlo en Alfresco."
        />
      }
    />
  );
}
