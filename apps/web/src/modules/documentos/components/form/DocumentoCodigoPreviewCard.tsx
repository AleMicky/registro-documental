import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, FileCode2, Loader2 } from "lucide-react";
import { useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  useMatrizCodificacionQuery,
  useParametrosRepositorioQuery,
} from "@/modules/catalogos";
import type { DocumentoFichaFormValues } from "../../schemas";
import { previewCodigoDocumental } from "../../services/codificacion.service";
import { NONE_VALUE } from "./documento-form.constants";

interface DocumentoCodigoPreviewCardProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  proyectoCodigo?: string;
  etapaCodigo?: string;
  especialidadCodigo?: string;
  tipoDocumentalCodigo?: string;
  selectedFileName?: string;
  useManualCode: boolean;
  onToggleManualCode: (manual: boolean) => void;
  disabled: boolean;
}

export function DocumentoCodigoPreviewCard({
  form,
  proyectoCodigo,
  etapaCodigo,
  especialidadCodigo,
  tipoDocumentalCodigo,
  selectedFileName,
  useManualCode,
  onToggleManualCode,
  disabled,
}: DocumentoCodigoPreviewCardProps) {
  const paramsQuery = useParametrosRepositorioQuery(true);
  const matrizQuery = useMatrizCodificacionQuery(true);

  const paramMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of paramsQuery.data ?? []) {
      map.set(p.clave, p.valor);
    }
    return map;
  }, [paramsQuery.data]);

  const institucion = paramMap.get("INSTITUCION_PREFIJO") || "INST";
  const docDigitos =
    Number.parseInt(paramMap.get("DOCUMENTO_CORRELATIVO_DIGITOS") || "3", 10) ||
    3;
  const revPrefijo = paramMap.get("REVISION_PREFIJO") || "RV";
  const revDigitos =
    Number.parseInt(paramMap.get("REVISION_DIGITOS") || "2", 10) || 2;

  const cleanProyecto = proyectoCodigo?.trim().toUpperCase() || "";
  const cleanEtapa =
    etapaCodigo && etapaCodigo !== NONE_VALUE
      ? etapaCodigo.trim().toUpperCase()
      : "";
  const cleanEsp =
    especialidadCodigo && especialidadCodigo !== NONE_VALUE
      ? especialidadCodigo.trim().toUpperCase()
      : "";
  const cleanTipo =
    tipoDocumentalCodigo && tipoDocumentalCodigo !== NONE_VALUE
      ? tipoDocumentalCodigo.trim().toUpperCase()
      : "";

  const isComplete = Boolean(
    cleanProyecto && cleanEtapa && cleanEsp && cleanTipo,
  );

  const previewQuery = useQuery({
    queryKey: [
      "documentos",
      "codificacion-preview",
      cleanProyecto,
      cleanEtapa,
      cleanEsp,
      cleanTipo,
    ],
    queryFn: () =>
      previewCodigoDocumental({
        proyectoCodigo: cleanProyecto,
        etapaCodigo: cleanEtapa,
        especialidadCodigo: cleanEsp,
        tipoDocumentalCodigo: cleanTipo,
      }),
    enabled: isComplete && !useManualCode,
    staleTime: 10_000,
  });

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

  const correlativoDisplay =
    previewQuery.data?.correlativo ?? "N".repeat(docDigitos);
  const revisionDisplay =
    previewQuery.data?.revision ?? `${revPrefijo}${"0".repeat(revDigitos)}`;

  const segments = [
    { label: "Institución", value: institucion, filled: true },
    { label: "Proyecto", value: cleanProyecto || "PRY-PPP", filled: Boolean(cleanProyecto) },
    { label: "Etapa", value: cleanEtapa || "ETEE", filled: Boolean(cleanEtapa) },
    { label: "Especialidad", value: cleanEsp || "ESP", filled: Boolean(cleanEsp) },
    { label: "Tipo doc.", value: cleanTipo || "TD", filled: Boolean(cleanTipo) },
    { label: "Correlativo", value: correlativoDisplay, filled: Boolean(previewQuery.data) },
    { label: "Revisión", value: revisionDisplay, filled: true },
  ];

  const fullPreviewCode =
    previewQuery.data?.codigoCompleto ??
    segments.map((s) => s.value).join("-");

  const fileExt = selectedFileName?.includes(".")
    ? selectedFileName.split(".").pop()?.toLowerCase()
    : null;

  return (
    <Card className="gap-0 overflow-hidden border-primary/25 bg-primary/[0.02] py-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileCode2 className="size-4 text-primary" />
          <CardTitle className="text-xs font-semibold tracking-tight">
            Codificación documental automática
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

        <div className="flex items-center gap-2">
          <Label
            htmlFor="doc-manual-code-switch"
            className="cursor-pointer text-[11px] text-muted-foreground"
          >
            Código manual
          </Label>
          <Switch
            id="doc-manual-code-switch"
            checked={useManualCode}
            onCheckedChange={(checked) => {
              onToggleManualCode(checked);
              if (!checked) {
                form.setValue("codigo", "", { shouldDirty: true });
              }
            }}
            disabled={disabled}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-3.5">
        {useManualCode ? (
          <div className="space-y-1">
            <Label htmlFor="doc-codigo-manual" className="text-xs font-medium">
              Código documental manual
            </Label>
            <Input
              id="doc-codigo-manual"
              className="h-8.5 font-mono text-xs"
              placeholder={fullPreviewCode}
              disabled={disabled}
              {...form.register("codigo")}
            />
            {form.formState.errors.codigo?.message && (
              <p className="text-[11px] font-medium text-destructive">
                {form.formState.errors.codigo.message}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  {isComplete
                    ? "Vista previa (se reservará al guardar)"
                    : "Estructura de código (completa los segmentos faltantes)"}
                </span>
                <div className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-foreground">
                  <span>{fullPreviewCode}</span>
                  {previewQuery.isFetching && (
                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                  )}
                </div>
                {isComplete && fileExt && (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    Archivo en Alfresco: {fullPreviewCode}.{fileExt}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  className={cn(
                    "rounded-md border px-2 py-1 text-center",
                    seg.filled
                      ? "border-primary/25 bg-background"
                      : "border-dashed border-amber-500/40 bg-amber-500/5",
                  )}
                >
                  <div className="truncate font-mono text-[11px] font-semibold text-foreground">
                    {seg.value}
                  </div>
                  <div className="truncate text-[9px] text-muted-foreground">
                    {seg.label}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
