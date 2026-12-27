import { Trash2, User, Users } from "lucide-react";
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
import type { AccesoRow } from "@/modules/repositorio/components/sitio-accesos/acceso.utils";

interface CarpetaAccesoTablaProps {
  rows: AccesoRow[];
  onRemove: (localIndex: number) => void;
}

export function CarpetaAccesoTabla({
  rows,
  onRemove,
}: CarpetaAccesoTablaProps) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border/80 px-3 py-6 text-center text-xs text-muted-foreground">
        Nadie tiene acceso asignado a esta carpeta.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border/70">
      <Table className="text-xs">
        <TableHeader>
          <TableRow>
            <TableHead className="px-3">Grupo o usuario</TableHead>
            <TableHead className="px-3">Puede</TableHead>
            <TableHead className="px-3">Viene de</TableHead>
            <TableHead className="w-12 px-3">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key}>
              <TableCell className="px-3 whitespace-normal">
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  {row.isGroup ? (
                    <Users className="size-3.5 shrink-0 text-primary" />
                  ) : (
                    <User className="size-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span className="break-all">{row.nombre}</span>
                </span>
              </TableCell>
              <TableCell className="px-3">
                {row.denegado ? (
                  <span className="text-destructive">
                    Denegado: {row.puede}
                  </span>
                ) : (
                  row.puede
                )}
              </TableCell>
              <TableCell className="px-3">
                <Badge
                  variant={
                    row.localIndex === undefined ? "secondary" : "default"
                  }
                  className="text-[11px]"
                >
                  {row.origen}
                </Badge>
              </TableCell>
              <TableCell className="px-3 text-right">
                {row.localIndex !== undefined && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Quitar acceso de ${row.nombre}`}
                    onClick={() => onRemove(row.localIndex!)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
