import { Hash } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatDateTime } from "@/lib/format";
import { useSitioCorrelativosQuery } from "@/modules/repositorio/hooks/useSitioConfig";

export function SitioCorrelativosTab({ siteId }: { siteId: string }) {
  const correlativosQuery = useSitioCorrelativosQuery(siteId);
  const correlativos = correlativosQuery.data ?? [];

  return (
    <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Hash className="size-4 shrink-0 text-primary" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              Correlativos del sitio
            </h3>
            <p className="text-xs text-muted-foreground">
              Último número usado por cada grupo; el siguiente documento lleva
              el número que sigue.
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="h-5 text-[11px] tabular-nums">
          {correlativos.length}
        </Badge>
      </div>
      <CardContent className="p-3 sm:p-4">
        {correlativosQuery.isLoading ? (
          <Skeleton className="h-24 w-full rounded-lg" />
        ) : correlativosQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(correlativosQuery.error)} />
        ) : correlativos.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/80 px-4 py-6 text-center text-xs text-muted-foreground">
            Este sitio todavía no ha generado ningún código.
          </p>
        ) : (
          <Table className="text-xs [&_td]:py-2 [&_th]:h-8.5">
            <TableHeader>
              <TableRow>
                <TableHead>Formato</TableHead>
                <TableHead>Grupo</TableHead>
                <TableHead className="w-[100px] text-right">
                  Último Nº
                </TableHead>
                <TableHead className="w-[160px]">Actualizado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {correlativos.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    {item.esquemaNombre}
                  </TableCell>
                  <TableCell className="font-mono text-[11px]">
                    {item.claveCompuesta}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold tabular-nums">
                    {item.ultimoNumero}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(item.updatedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
