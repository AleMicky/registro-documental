import { Globe, Hash, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CatCorrelativoSerie } from "../types/correlativos.types";
import type { CatMetadatoCampo } from "../types/metadatos.types";

interface GlobalConfigBarProps {
  globalMetadatos: CatMetadatoCampo[];
  expedienteSerie: CatCorrelativoSerie | null;
  documentoGenericSerie: CatCorrelativoSerie | null;
  isLoading?: boolean;
  onOpenGlobalMetadatos: () => void;
  onOpenGlobalCorrelativos: () => void;
}

export function GlobalConfigBar({
  globalMetadatos,
  expedienteSerie,
  documentoGenericSerie,
  isLoading = false,
  onOpenGlobalMetadatos,
  onOpenGlobalCorrelativos,
}: GlobalConfigBarProps) {
  const activeGlobalMetas = globalMetadatos.filter((m) => m.activo);
  const previewLabels = activeGlobalMetas.slice(0, 3).map((m) => m.etiqueta);
  const extraCount = Math.max(0, activeGlobalMetas.length - previewLabels.length);

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <div className="grid divide-y divide-border/70 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Metadatos Globales */}
        <div className="flex items-center justify-between gap-3 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400">
              <Globe className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-foreground">
                  Metadatos globales
                </span>
                <Badge
                  variant="outline"
                  className="h-4.5 px-1.5 text-[10px] font-medium tabular-nums"
                >
                  {isLoading
                    ? "…"
                    : `${activeGlobalMetas.length} activo${activeGlobalMetas.length === 1 ? "" : "s"}`}
                </Badge>
                {globalMetadatos.length > activeGlobalMetas.length && (
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    ({globalMetadatos.length} total)
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-muted-foreground">
                {previewLabels.length > 0 ? (
                  <>
                    Aplican a todos los documentos:{" "}
                    <span className="text-foreground/80">
                      {previewLabels.join(" · ")}
                      {extraCount > 0 ? ` +${extraCount}` : ""}
                    </span>
                  </>
                ) : (
                  "Campos comunes aplicados a todos los documentos sin importar el tipo."
                )}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7.5 shrink-0 gap-1.5 px-2.5 text-xs"
            onClick={onOpenGlobalMetadatos}
          >
            <Settings2 className="size-3.5" />
            Gestionar
          </Button>
        </div>

        {/* Correlativos Globales */}
        <div className="flex items-center justify-between gap-3 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <Hash className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-foreground">
                  Correlativos globales
                </span>
                {expedienteSerie ? (
                  <Badge
                    variant="secondary"
                    className="h-4.5 px-1.5 font-mono text-[10px] font-medium"
                    title={`Próximo código de expediente (${expedienteSerie.nombre})`}
                  >
                    Exp: {expedienteSerie.proximoCodigo}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="h-4.5 px-1.5 text-[10px] text-muted-foreground"
                  >
                    Exp: sin serie
                  </Badge>
                )}
                {documentoGenericSerie && (
                  <Badge
                    variant="outline"
                    className="h-4.5 px-1.5 font-mono text-[10px] font-medium"
                    title="Serie genérica para documentos sin tipo o sin serie propia"
                  >
                    Doc: {documentoGenericSerie.proximoCodigo}
                  </Badge>
                )}
              </div>
              <p className="truncate text-[11px] text-muted-foreground">
                Numeración automática de expedientes y respaldo genérico de
                documentos.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7.5 shrink-0 gap-1.5 px-2.5 text-xs"
            onClick={onOpenGlobalCorrelativos}
          >
            <Settings2 className="size-3.5" />
            Configurar
          </Button>
        </div>
      </div>
    </Card>
  );
}
