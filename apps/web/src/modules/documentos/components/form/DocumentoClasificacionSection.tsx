import { Clock, Loader2, Lock, Shield, Sparkles } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  CatTipoDocumental,
  CorrelativoPreviewResponse,
} from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADOS,
  TIPOS_DOCUMENTALES,
} from "../../constants";
import type { DocumentoFichaFormValues } from "../../schemas";
import type { SelectedSpaceFolder } from "../../types";
import { CONFIDENCIALIDAD_STYLES, NONE_VALUE } from "./documento-form.constants";

interface DocumentoClasificacionSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  isEdit: boolean;
  isSubmitting: boolean;
  targetFolder: SelectedSpaceFolder | null;
  catalogTipos: CatTipoDocumental[];
  selectedCatalogTipo: CatTipoDocumental | null;
  activeTipoCodigo?: string;
  correlativoPreview?: CorrelativoPreviewResponse;
  manualCodigoBlocked: boolean;
  isSuggestingCode: boolean;
  expedientes: Expediente[];
  descripcionLength: number;
  onSuggestCode: () => void;
}

export function DocumentoClasificacionSection({
  form,
  isEdit,
  isSubmitting,
  targetFolder,
  catalogTipos,
  selectedCatalogTipo,
  activeTipoCodigo,
  correlativoPreview,
  manualCodigoBlocked,
  isSuggestingCode,
  expedientes,
  descripcionLength,
  onSuggestCode,
}: DocumentoClasificacionSectionProps) {
  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[10px] font-semibold text-primary">
            2
          </span>
          <CardTitle className="text-xs font-semibold tracking-tight">
            Identificación y clasificación
          </CardTitle>
        </div>
        {selectedCatalogTipo?.plazoRetencionAnios != null && (
          <Badge
            variant="outline"
            className="h-5 gap-1 px-2 text-[10px] font-normal text-muted-foreground"
          >
            <Clock className="size-2.5" />
            Retención: {selectedCatalogTipo.plazoRetencionAnios} año(s)
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-3 p-3.5">
        {/* Título */}
        <div className="space-y-1">
          <Label
            htmlFor="doc-titulo"
            className="text-xs font-medium text-foreground"
          >
            Título documental
            <span className="ml-0.5 text-destructive">*</span>
          </Label>
          <Input
            id="doc-titulo"
            placeholder="Ej. Resolución Administrativa N° 045/2026"
            disabled={isSubmitting}
            className={cn(
              "h-8.5 text-xs",
              form.formState.errors.titulo &&
                "border-destructive focus-visible:ring-destructive",
            )}
            {...form.register("titulo")}
          />
          {form.formState.errors.titulo?.message && (
            <p className="text-[11px] font-medium text-destructive">
              {form.formState.errors.titulo.message}
            </p>
          )}
        </div>

        {/* Tipo documental + Código / Estado */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium text-foreground">
              Tipo documental
            </Label>
            <Controller
              control={form.control}
              name="tipoDocumental"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="h-8.5 w-full text-xs">
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Sin especificar</SelectItem>
                    {catalogTipos.length > 0
                      ? catalogTipos.map((tipo) => (
                          <SelectItem key={tipo.id} value={tipo.codigo}>
                            {tipo.nombre}
                          </SelectItem>
                        ))
                      : TIPOS_DOCUMENTALES.map((tipo) => (
                          <SelectItem key={tipo} value={tipo}>
                            {tipo}
                          </SelectItem>
                        ))}
                  </SelectContent>
                </Select>
              )}
            />
            {selectedCatalogTipo?.descripcion && (
              <p className="truncate text-[10px] text-muted-foreground">
                {selectedCatalogTipo.descripcion}
              </p>
            )}
          </div>

          {!isEdit ? (
            <div className="space-y-1">
              <Label
                htmlFor="doc-codigo"
                className="flex items-center gap-1 text-xs font-medium text-foreground"
              >
                <span>
                  {correlativoPreview?.hasSerie &&
                  correlativoPreview.autoAsignar
                    ? "Código (automático)"
                    : "Código documental"}
                </span>
                {manualCodigoBlocked && (
                  <Lock className="size-3 text-muted-foreground" />
                )}
              </Label>
              <div className="flex gap-1.5">
                <Input
                  id="doc-codigo"
                  placeholder={
                    correlativoPreview?.proximoCodigo ?? "Ej. RES-2026-0001"
                  }
                  disabled={isSubmitting || manualCodigoBlocked}
                  className="h-8.5 font-mono text-xs"
                  {...form.register("codigo")}
                />
                {!manualCodigoBlocked && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8.5 shrink-0 gap-1 px-2.5 text-xs"
                    disabled={
                      (!activeTipoCodigo &&
                        !correlativoPreview?.proximoCodigo) ||
                      isSuggestingCode ||
                      isSubmitting
                    }
                    onClick={onSuggestCode}
                    title="Sugerir código correlativo"
                  >
                    {isSuggestingCode ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5 text-primary" />
                    )}
                    <span className="hidden sm:inline">Sugerir</span>
                  </Button>
                )}
              </div>
              {correlativoPreview?.hasSerie &&
                correlativoPreview.proximoCodigo && (
                  <p className="text-[10px] text-muted-foreground">
                    {manualCodigoBlocked
                      ? "Asignación automática obligatoria: "
                      : correlativoPreview.autoAsignar
                        ? "Si queda vacío se asignará: "
                        : "Siguiente en serie: "}
                    <span className="font-mono font-medium text-foreground">
                      {correlativoPreview.proximoCodigo}
                    </span>
                  </p>
                )}
              {form.formState.errors.codigo?.message && (
                <p className="text-[11px] font-medium text-destructive">
                  {form.formState.errors.codigo.message}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <Label className="text-xs font-medium text-foreground">
                Estado documental
              </Label>
              <Controller
                control={form.control}
                name="estado"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="h-8.5 w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DOCUMENTO_ESTADOS.map((estado) => (
                        <SelectItem key={estado} value={estado}>
                          {DOCUMENTO_ESTADO_LABELS[estado]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}
        </div>

        {/* Expediente asociado (cuando aplica) */}
        {!isEdit && !targetFolder && (
          <div className="space-y-1">
            <Label className="text-xs font-medium text-foreground">
              Expediente asociado (opcional)
            </Label>
            <Controller
              control={form.control}
              name="expedienteId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="h-8.5 w-full text-xs">
                    <SelectValue placeholder="Sin expediente asociado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>
                      Sin expediente asociado
                    </SelectItem>
                    {expedientes.map((exp) => (
                      <SelectItem key={exp.id} value={exp.id}>
                        {exp.codigo} — {exp.titulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        )}

        {/* Confidencialidad — selector visual compacto */}
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Shield className="size-3.5 text-muted-foreground" />
            Nivel de confidencialidad
          </Label>
          <Controller
            control={form.control}
            name="confidencialidad"
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {DOCUMENTO_CONFIDENCIALIDADES.map((nivel) => {
                  const isSelected = field.value === nivel;
                  const style = CONFIDENCIALIDAD_STYLES[nivel];
                  return (
                    <button
                      key={nivel}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => field.onChange(nivel)}
                      className={cn(
                        "flex h-8 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-all",
                        isSelected
                          ? style.active
                          : "border-border/80 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                        isSubmitting && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          style.dot,
                        )}
                      />
                      <span className="truncate">
                        {DOCUMENTO_CONFIDENCIALIDAD_LABELS[nivel]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          />
        </div>

        {/* Descripción */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="doc-descripcion"
              className="text-xs font-medium text-foreground"
            >
              Descripción / Resumen
            </Label>
            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {descripcionLength}/2000
            </span>
          </div>
          <textarea
            id="doc-descripcion"
            rows={2}
            disabled={isSubmitting}
            placeholder="Notas breves, resumen ejecutivo o referencias del documento..."
            className={cn(
              "flex w-full resize-y rounded-md border bg-background px-2.5 py-1.5 text-xs shadow-2xs transition-colors placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
              form.formState.errors.descripcion
                ? "border-destructive focus-visible:ring-destructive"
                : "border-input",
            )}
            {...form.register("descripcion")}
          />
          {form.formState.errors.descripcion?.message && (
            <p className="text-[11px] font-medium text-destructive">
              {form.formState.errors.descripcion.message}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
