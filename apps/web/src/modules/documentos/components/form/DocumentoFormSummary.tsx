import { CheckCircle2, Circle, Layers, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  type CatTipoDocumental,
  type CorrelativoPreviewResponse,
  DISPOSICION_FINAL_LABELS,
} from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_ESTADO_LABELS,
} from "../../constants";
import type {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
  SelectedSpaceFolder,
} from "../../types";
import {
  type ChecklistItem,
  CONFIDENCIALIDAD_STYLES,
  focusElementById,
  type FormPageMeta,
  NONE_VALUE,
} from "./documento-form.constants";

interface DocumentoFormSummaryProps {
  meta: FormPageMeta;
  isEdit: boolean;
  isSubmitting: boolean;
  documento: Documento | null;
  targetFolder: SelectedSpaceFolder | null;
  selectedExpediente: Expediente | null;
  selectedCatalogTipo: CatTipoDocumental | null;
  activeTipoCodigo?: string;
  watchedCodigo?: string;
  watchedConfidencialidad?: string;
  watchedEstado?: DocumentoEstado;
  correlativoPreview?: CorrelativoPreviewResponse;
  manualCodigoBlocked: boolean;
  checklist: ChecklistItem[];
  onBack: () => void;
}

export function DocumentoFormSummary({
  meta,
  isEdit,
  isSubmitting,
  documento,
  targetFolder,
  selectedExpediente,
  selectedCatalogTipo,
  activeTipoCodigo,
  watchedCodigo,
  watchedConfidencialidad,
  watchedEstado,
  correlativoPreview,
  manualCodigoBlocked,
  checklist,
  onBack,
}: DocumentoFormSummaryProps) {
  const completedChecks = checklist.filter((i) => i.done).length;
  const allChecksDone = completedChecks === checklist.length;
  const SubmitIcon = meta.submitIcon;

  const resolvedCodigoDisplay = isEdit
    ? documento?.codigo || "—"
    : manualCodigoBlocked
      ? (correlativoPreview?.proximoCodigo ?? "Automático")
      : watchedCodigo?.trim() ||
        (correlativoPreview?.autoAsignar && correlativoPreview.proximoCodigo
          ? `${correlativoPreview.proximoCodigo} (auto)`
          : "Opcional");

  return (
    <aside className="space-y-3 lg:sticky lg:top-18">
      <Card className="gap-0 overflow-hidden border-border/80 py-0">
        <CardHeader className="border-b border-border/70 bg-muted/25 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold">
              <Layers className="size-3.5 text-primary" />
              Resumen de ficha
            </CardTitle>
            <Badge
              variant="outline"
              className={cn(
                "h-5 px-1.5 font-mono text-[10px] tabular-nums",
                allChecksDone
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              {completedChecks}/{checklist.length}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-3.5 text-xs">
          <dl className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <dt className="shrink-0 text-[11px] text-muted-foreground">
                Destino
              </dt>
              <dd className="min-w-0 text-right font-medium text-foreground">
                {targetFolder ? (
                  <span
                    className="block truncate font-mono text-[11px]"
                    title={targetFolder.displayPath}
                  >
                    {targetFolder.folderName}
                  </span>
                ) : selectedExpediente ? (
                  <span
                    className="block truncate text-[11px]"
                    title={`${selectedExpediente.codigo} — ${selectedExpediente.titulo}`}
                  >
                    {selectedExpediente.codigo}
                  </span>
                ) : isEdit && documento?.expediente ? (
                  <span className="block truncate text-[11px]">
                    {documento.expediente.codigo}
                  </span>
                ) : (
                  <span className="text-[11px] font-normal text-muted-foreground">
                    Repositorio general
                  </span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="shrink-0 text-[11px] text-muted-foreground">
                Tipo
              </dt>
              <dd className="truncate font-medium text-foreground">
                {selectedCatalogTipo?.nombre ??
                  activeTipoCodigo ?? (
                    <span className="font-normal text-muted-foreground">
                      Sin especificar
                    </span>
                  )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="shrink-0 text-[11px] text-muted-foreground">
                Código
              </dt>
              <dd className="truncate font-mono text-[11px] text-foreground">
                {resolvedCodigoDisplay}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="shrink-0 text-[11px] text-muted-foreground">
                Acceso
              </dt>
              <dd>
                {watchedConfidencialidad &&
                watchedConfidencialidad !== NONE_VALUE ? (
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-5 gap-1 px-1.5 text-[10px]",
                      CONFIDENCIALIDAD_STYLES[
                        watchedConfidencialidad as DocumentoConfidencialidad
                      ]?.active,
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        CONFIDENCIALIDAD_STYLES[
                          watchedConfidencialidad as DocumentoConfidencialidad
                        ]?.dot,
                      )}
                    />
                    {
                      DOCUMENTO_CONFIDENCIALIDAD_LABELS[
                        watchedConfidencialidad as DocumentoConfidencialidad
                      ]
                    }
                  </Badge>
                ) : (
                  <span className="text-[11px] text-muted-foreground">—</span>
                )}
              </dd>
            </div>

            {isEdit && watchedEstado && (
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-[11px] text-muted-foreground">
                  Estado
                </dt>
                <dd>
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                    {DOCUMENTO_ESTADO_LABELS[watchedEstado]}
                  </Badge>
                </dd>
              </div>
            )}

            {selectedCatalogTipo &&
              (selectedCatalogTipo.plazoRetencionAnios != null ||
                selectedCatalogTipo.disposicionFinal) && (
                <div className="rounded-md border border-border/70 bg-muted/30 px-2.5 py-2 text-[11px]">
                  <div className="font-medium text-foreground">
                    Política de retención
                  </div>
                  <div className="mt-0.5 text-muted-foreground">
                    {selectedCatalogTipo.plazoRetencionAnios != null
                      ? `${selectedCatalogTipo.plazoRetencionAnios} año(s)`
                      : "Sin plazo"}
                    {selectedCatalogTipo.disposicionFinal
                      ? ` · ${DISPOSICION_FINAL_LABELS[selectedCatalogTipo.disposicionFinal]}`
                      : ""}
                  </div>
                </div>
              )}
          </dl>

          <Separator />

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              Campos obligatorios
            </div>
            <ul className="space-y-1">
              {checklist.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => focusElementById(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[11px] transition-colors hover:bg-muted/60",
                      item.done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground",
                    )}
                  >
                    {item.done ? (
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="size-3.5 shrink-0 text-amber-500" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <Separator />

          <div className="flex flex-col gap-1.5">
            <Button
              type="submit"
              size="sm"
              className="h-8.5 w-full gap-1.5 text-xs"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <SubmitIcon className="size-3.5" />
              )}
              {meta.submitLabel}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7.5 w-full text-xs text-muted-foreground"
              onClick={onBack}
              disabled={isSubmitting}
            >
              Cancelar y volver
            </Button>
          </div>
        </CardContent>
      </Card>
    </aside>
  );
}
