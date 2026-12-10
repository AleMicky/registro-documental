import { FileText, FolderOpen, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { ActionIconButton, EmptyState, StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import {
  EXPEDIENTE_ESTADO_LABELS,
  EXPEDIENTE_ESTADO_VARIANTS,
} from "../schemas/expediente.schema";
import type { Expediente } from "../types/expediente.types";

interface ExpedientesTableProps {
  items: Expediente[];
  isDeleting: boolean;
  onEdit: (expediente: Expediente) => void;
  onDelete: (expediente: Expediente) => void;
}

export function ExpedientesTable({
  items,
  isDeleting,
  onEdit,
  onDelete,
}: ExpedientesTableProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<FolderOpen className="size-10" />}
        title="No se encontraron expedientes"
        description="Crea un nuevo expediente para generar automáticamente su carpeta en Alfresco."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Título</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="hidden md:table-cell">
              Ruta Alfresco
            </TableHead>
            <TableHead className="hidden sm:table-cell">Creado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((exp) => (
            <TableRow key={exp.id}>
              <TableCell className="font-mono text-xs font-medium">
                {exp.codigo}
              </TableCell>
              <TableCell>
                <div className="font-medium text-foreground">{exp.titulo}</div>
                {exp.descripcion && (
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    {exp.descripcion}
                  </p>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge
                  value={exp.estado}
                  labels={EXPEDIENTE_ESTADO_LABELS}
                  variants={EXPEDIENTE_ESTADO_VARIANTS}
                />
              </TableCell>
              <TableCell className="hidden max-w-[220px] truncate text-xs text-muted-foreground md:table-cell">
                {exp.alfrescoPath ?? "—"}
              </TableCell>
              <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                {formatDate(exp.createdAt)}
              </TableCell>
              <TableCell className="text-right">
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
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
