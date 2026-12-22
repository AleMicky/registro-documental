import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, FileCode2, Loader2, Lock } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useMatrizCodificacionQuery } from "@/modules/catalogos";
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
  metadatosExtra,
  selectedFileName,
}: DocumentoCodigoPreviewCardProps) {
  const matrizQuery = useMatrizCodificacionQuery(true);

  const valores = useMemo<Record<string, unknown>>(
    () => ({
      ...(metadatosExtra ?? {}),
      proyectoCodigo: cleanSelectValue(proyectoCodigo),
      etapaCodigo: cleanSelectValue(etapaCodigo),
      especialidadCodigo: cleanSelectValue(especialidadCodigo),
      tipoDocumental: cleanSelectValue(tipoDocumentalCodigo),
      confidencialidad: cleanSelectValue(confidencialidad),
      estado: cleanSelectValue(estado),
      responsable: cleanSelectValue(responsable),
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

  const cleanEtapa = cleanSelectValue(etapaCodigo)?.toUpperCase() ?? "";
  const cleanEsp = cleanSelectValue(especialidadCodigo)?.toUpperCase() ?? "";
  const cleanTipo = cleanSelectValue(tipoDocumentalCodigo)?.toUpperCase() ?? "";

  const matrixStatus = useMemo<"valid" | "warning" | null>(() => {
    const rows = (matrizQuery.data ?? []).filter((r) => r.vigente);
    if (!cleanEtapa || !cleanEsp || !cleanTipo || rows.length === 0) {
      return null;
    }
    const validCodes = new Set(rows.map((r) => r.codigo.trim().toUpperCase()));
    const allInMatrix =
      validCodes.has(cleanEtapa) &&
      validCodes.has(cleanEsp) &&
      validCodes.has(cleanTipo);
    return allInMatrix ? "valid" : "warning";
  }, [matrizQuery.data, cleanEtapa, cleanEsp, cleanTipo]);

  const preview = previewQuery.data;
  const fileExt = selectedFileName?.includes(".")
    ? selectedFileName.split(".").pop()?.toLowerCase()
    : null;

  return (
    <Card className="gap-0 overflow-hidden border-primary/25 bg-primary/[0.02] py-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileCode2 className="size-4 text-primary" />
          <CardTitle className="text-xs font-semibold tracking-tight">
            {preview?.esquemaNombre ?? "Codificación documental automática"}
          </CardTitle>
          {matrixStatus === "valid" && (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-emerald-500/35 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 className="size-2.5" />
              En matriz
            </Badge>
          )}
          {matrixStatus === "warning" && (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-400"
            >
              <AlertTriangle className="size-2.5" />
              Fuera de matriz
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {preview?.correlativoPorCarpeta && (
            <Badge variant="outline" className="h-5 px-2 text-[10px]">
              Correlativo por carpeta
            </Badge>
          )}
          <Badge
            variant="secondary"
            className="h-5 gap-1 px-2 text-[10px] font-medium"
          >
            <Lock className="size-2.5" />
            Generación automática
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-3.5">
        <div className="rounded-lg border border-border/70 bg-background px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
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
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Pendientes: {preview.faltantes.join(", ")}
                </p>
              )}
            </div>
          </div>
        </div>

        {preview && preview.segmentosResueltos.length > 0 && (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
            {preview.segmentosResueltos.map((seg) => (
              <div
                key={`${seg.orden}-${seg.etiqueta}`}
                className={cn(
                  "rounded-md border px-2 py-1 text-center",
                  seg.completo
                    ? "border-primary/25 bg-background"
                    : "border-dashed border-amber-500/40 bg-amber-500/5",
                )}
              >
                <div className="truncate font-mono text-[11px] font-semibold text-foreground">
                  {seg.valor}
                </div>
                <div className="truncate text-[9px] text-muted-foreground">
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
