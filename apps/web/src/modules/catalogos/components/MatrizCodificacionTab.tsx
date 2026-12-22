import { ErrorAlert } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { useMatrizCodificacionQuery } from "../hooks/useMatrizCodificacion";
import {
  CatalogStatusBadge,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
} from "./CatalogosUi";

export function MatrizCodificacionTab() {
  const query = useMatrizCodificacionQuery(false);

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  return (
    <CompactCatalogCard
      toolbar={
        <span className="text-xs font-semibold text-foreground">
          Matriz Maestra de Codificación (EC-PRY-PPP-ETEE-ESP-TD-NNN-RVXX)
        </span>
      }
    >
      <Table className={COMPACT_TABLE_CLASS}>
        <TableHeader>
          <TableRow>
            <TableHead>Segmento</TableHead>
            <TableHead>Código</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Regla de aplicación</TableHead>
            <TableHead>Responsable</TableHead>
            <TableHead>Vigencia</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(query.data ?? []).map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-semibold">{item.segmento}</TableCell>
              <TableCell className="font-mono font-semibold">
                {item.codigo}
              </TableCell>
              <TableCell>{item.descripcion}</TableCell>
              <TableCell className="text-muted-foreground">
                {item.reglaAplicacion}
              </TableCell>
              <TableCell>{item.responsable}</TableCell>
              <TableCell>
                <CatalogStatusBadge
                  active={item.vigente}
                  activeLabel="Vigente"
                  inactiveLabel="Inactiva"
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </CompactCatalogCard>
  );
}
