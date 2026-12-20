import { FileText, FolderOpen, Pencil, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ActionIconButton,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  StatusBadge,
  type DataTableColumnDef,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { PaginationMeta } from "@/types/pagination.types";
import {
  EXPEDIENTE_ESTADO_LABELS,
  EXPEDIENTE_ESTADO_VARIANTS,
} from "../schemas/expediente.schema";
import type { Expediente } from "../types/expediente.types";

interface ExpedientesTableProps {
  items: Expediente[];
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
  isDeleting: boolean;
  onEdit: (expediente: Expediente) => void;
  onDelete: (expediente: Expediente) => void;
}

export function ExpedientesTable({
  items,
  meta,
  onPageChange,
  isDeleting,
  onEdit,
  onDelete,
}: ExpedientesTableProps) {
  const columns = useMemo<DataTableColumnDef<Expediente>[]>(
    () => [
      {
        accessorKey: "codigo",
        meta: {
          label: "Código",
          cellClassName: "font-mono text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Código" />
        ),
        cell: ({ row }) => row.original.codigo,
      },
      {
        accessorKey: "titulo",
        meta: { label: "Título" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Título" />
        ),
        cell: ({ row }) => {
          const exp = row.original;
          return (
            <div>
              <div className="font-medium text-foreground">{exp.titulo}</div>
              {exp.descripcion && (
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {exp.descripcion}
                </p>
              )}
            </div>
          );
        },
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
            labels={EXPEDIENTE_ESTADO_LABELS}
            variants={EXPEDIENTE_ESTADO_VARIANTS}
          />
        ),
      },
      {
        accessorKey: "alfrescoPath",
        meta: {
          label: "Ruta Alfresco",
          className: "hidden md:table-cell",
          cellClassName: "max-w-[220px] truncate text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ruta Alfresco" />
        ),
        cell: ({ row }) => row.original.alfrescoPath ?? "—",
      },
      {
        accessorKey: "createdAt",
        meta: {
          label: "Creado",
          className: "hidden sm:table-cell",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Creado" />
        ),
        cell: ({ row }) => formatDate(row.original.createdAt),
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
          const exp = row.original;
          return (
            <div className="inline-flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                asChild
                title="Ver documentos del expediente"
              >
                <Link to={`/documentos?expedienteId=${exp.id}`}>
                  <FileText className="size-4" />
                </Link>
              </Button>
              <ActionIconButton
                label="Editar expediente"
                icon={<Pencil className="size-4" />}
                onClick={() => onEdit(exp)}
              />
              <ActionIconButton
                label="Eliminar expediente"
                icon={<Trash2 className="size-4" />}
                onClick={() => onDelete(exp)}
                disabled={isDeleting}
                destructive
              />
            </div>
          );
        },
      },
    ],
    [isDeleting, onDelete, onEdit],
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
          icon={<FolderOpen className="size-10" />}
          title="No se encontraron expedientes"
          description="Crea un nuevo expediente para generar automáticamente su carpeta en Alfresco."
        />
      }
    />
  );
}
