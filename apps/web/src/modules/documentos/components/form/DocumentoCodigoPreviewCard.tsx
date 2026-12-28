import { useQuery } from "@tanstack/react-query";
import { FileCode2, Loader2, Lock } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { previewCodigoDinamico } from "../../services/codificacion.service";
import { NONE_VALUE } from "./documento-form.constants";

interface DocumentoCodigoPreviewCardProps {
  folderId?: string;
  proyectoCodigo?: string;
  etapaCodigo?: string;
  especialidadCodigo?: string;
  tipoDocumentalCodigo?: string;
  confidencialidad?: string;
  estado?: string;
  responsable?: string;
  fechaDocumento?: string;
  metadatosExtra?: Record<string, string>;
  selectedFileName?: string;
}

function cleanSelectValue(val?: string): string | undefined {
  if (!val || val === NONE_VALUE) return undefined;
  const trimmed = val.trim();
  return trimmed || undefined;
}

export function DocumentoCodigoPreviewCard({
  folderId,
  proyectoCodigo,
  etapaCodigo,
  especialidadCodigo,
  tipoDocumentalCodigo,
  confidencialidad,
  estado,
  responsable,
  fechaDocumento,
  metadatosExtra,
  selectedFileName,
}: DocumentoCodigoPreviewCardProps) {
  const valores = useMemo<Record<string, unknown>>(
    () => ({
      ...(metadatosExtra ?? {}),
      proyectoCodigo:
        cleanSelectValue(proyectoCodigo) ?? metadatosExtra?.proyectoCodigo,
      etapaCodigo: cleanSelectValue(etapaCodigo),
      especialidadCodigo: cleanSelectValue(especialidadCodigo),
      tipoDocumental: cleanSelectValue(tipoDocumentalCodigo),
      confidencialidad: cleanSelectValue(confidencialidad),
      estado: cleanSelectValue(estado),
      responsable: cleanSelectValue(responsable),
      fechaDocumento: fechaDocumento || undefined,
    }),
    [
      metadatosExtra,
      proyectoCodigo,
      etapaCodigo,
      especialidadCodigo,
      tipoDocumentalCodigo,
      confidencialidad,
      estado,
      responsable,
      fechaDocumento,
    ],
  );

  const previewQuery = useQuery({
    queryKey: [
      "documentos",
      "codificacion-preview-dinamico",
      folderId ?? "",
      JSON.stringify(valores),
    ],
    queryFn: () => previewCodigoDinamico(valores, { folderId }),
    staleTime: 10_000,
  });

  const preview = previewQuery.data;
  const fileExt = selectedFileName?.includes(".")
    ? selectedFileName.split(".").pop()?.toLowerCase()
    : null;

  return (
    <Card className="gap-0 overflow-hidden border-primary/25 bg-primary/[0.02] py-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 className="size-4 shrink-0 text-primary" />
          <h4 className="truncate text-xs font-semibold tracking-tight text-foreground">
            {preview?.esquemaNombre ?? "Codificación documental automática"}
          </h4>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {preview?.correlativoPorCarpeta && (
            <Badge variant="outline" className="h-5 px-2 text-[11px]">
              Correlativo por carpeta
            </Badge>
          )}
          <Badge
            variant="secondary"
            className="h-5 gap-1 px-2 text-[11px] font-medium"
          >
            <Lock className="size-2.5" />
            Generación automática
          </Badge>
        </div>
      </div>

      <CardContent className="space-y-3 p-3.5">
        <div className="rounded-lg border border-border/70 bg-background px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {preview?.listoParaGenerar
                  ? "Vista previa (el correlativo se reservará automáticamente al guardar)"
                  : "Completa los metadatos marcados para generar el código automático"}
              </span>
              <div className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-foreground">
                <span>{preview?.codigoCompleto ?? "Calculando estructura..."}</span>
                {previewQuery.isFetching && (
                  <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                )}
              </div>
              {preview?.listoParaGenerar && fileExt && (
                <p className="font-mono text-[11px] text-muted-foreground">
                  Archivo en Alfresco: {preview.codigoCompleto}.{fileExt}
                </p>
              )}
              {preview && preview.faltantes.length > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Pendientes: {preview.faltantes.join(", ")}
                </p>
              )}
            </div>
          </div>
        </div>

        {preview && preview.segmentosResueltos.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {preview.segmentosResueltos.map((seg) => (
              <div
                key={`${seg.orden}-${seg.etiqueta}`}
                className={cn(
                  "min-w-20 flex-1 rounded-md border px-2 py-1 text-center",
                  seg.completo
                    ? "border-primary/25 bg-background"
                    : "border-dashed border-amber-500/40 bg-amber-500/5",
                )}
              >
                <div className="truncate font-mono text-[11px] font-semibold text-foreground">
                  {seg.valor}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {seg.etiqueta}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
