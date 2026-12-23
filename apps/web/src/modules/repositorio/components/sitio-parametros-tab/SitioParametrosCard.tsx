import type { SitioConfigDetalle } from "@/modules/repositorio/types/sitio-config.types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSitioParametrosTabModel } from "@/modules/repositorio/hooks/sitio-parametros-tab/useSitioParametrosTabModel";

interface SitioParametrosCardProps {
  detalle: SitioConfigDetalle;
  form: ReturnType<typeof useSitioParametrosTabModel>["form"];
}

export function SitioParametrosCard({
  detalle,
  form,
}: SitioParametrosCardProps) {
  return (
    <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
      <div className="border-b border-border/70 px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">
          Parámetros del Sitio (Override sobre Global)
        </h3>
        <p className="text-xs text-muted-foreground">
          Deja vacío el campo de sitio para heredar automáticamente el valor
          global configurado en Catálogos.
        </p>
      </div>
      <CardContent className="p-3 sm:p-4">
        <Table className="text-xs [&_td]:py-2 [&_th]:h-8.5">
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[220px]">Parámetro</TableHead>
              <TableHead className="w-[160px]">Valor global</TableHead>
              <TableHead className="min-w-[200px]">
                Override del sitio
              </TableHead>
              <TableHead className="w-[96px]">Origen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {detalle.parametrosResueltos.map((param) => (
              <TableRow key={param.clave}>
                <TableCell className="whitespace-normal">
                  <p className="font-mono text-xs font-medium text-foreground">
                    {param.clave}
                  </p>
                  {param.descripcion && (
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                      {param.descripcion}
                    </p>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {param.valorGlobal}
                </TableCell>
                <TableCell>
                  <Input
                    {...form.register(`parametrosOverride.${param.clave}`)}
                    placeholder={`Heredar (${param.valorGlobal})`}
                    className="h-8 w-full font-mono text-xs"
                  />
                </TableCell>
                <TableCell>
                  <Badge
                    variant={param.esOverride ? "default" : "secondary"}
                    className="h-5 text-[10px]"
                  >
                    {param.esOverride ? "Sitio" : "Global"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
