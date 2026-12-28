import { useEstadosDocumento } from "../../hooks/useEstadosDocumento";
import { Clock } from "lucide-react";
import type { ReactNode } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import type { DocumentoFichaFormValues } from "../../schemas";
import { ConfidencialidadSelector } from "./ConfidencialidadSelector";
import { NONE_VALUE } from "./documento-form.constants";

interface DocumentoClasificacionSectionProps {
  form: UseFormReturn<DocumentoFichaFormValues>;
  isEdit: boolean;
  isSubmitting: boolean;
  /** Claves que el sitio tiene en sus metadatos. */
  camposVisibles: string[];
  catalogTipos: CatTipoDocumental[];
  selectedCatalogTipo: CatTipoDocumental | null;
  descripcionLength: number;
  /** Campos configurados en el motor, dentro de la misma tarjeta. */
  children?: ReactNode;
}

export function DocumentoClasificacionSection({
  form,
  isEdit,
  isSubmitting,
  camposVisibles,
  catalogTipos,
  selectedCatalogTipo,
  descripcionLength,
  children,
}: DocumentoClasificacionSectionProps) {
  const visible = new Set(camposVisibles);
  const { errors } = form.formState;
  const { etiqueta, retirados, inicial } = useEstadosDocumento();
  // Editando la ficha solo se retira o reactiva; lo demás va por el flujo.
  const estadoGuardado = form.formState.defaultValues?.estado ?? "";
  const opcionesEstado = [
    ...new Set([
      estadoGuardado,
      ...retirados,
      ...(retirados.includes(estadoGuardado) && inicial ? [inicial] : []),
    ]),
  ]
    .filter(Boolean)
    .map((value) => ({ value, label: etiqueta(value) }));
  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <div className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[11px] font-semibold text-primary">
            2
          </span>
          <CardTitle className="text-xs font-semibold tracking-tight">
            Metadatos del documento
          </CardTitle>
        </div>
        {selectedCatalogTipo?.plazoRetencionAnios != null && (
          <Badge
            variant="outline"
            className="h-5 gap-1 px-2 text-[11px] font-normal text-muted-foreground"
          >
            <Clock className="size-2.5" />
            Retención: {selectedCatalogTipo.plazoRetencionAnios} año(s)
          </Badge>
        )}
      </div>

      <CardContent className="space-y-3 p-3.5">
        <FormField
          compact
          required
          label="Título documental"
          htmlFor="doc-titulo"
          error={errors.titulo?.message}
        >
          <Input
            id="doc-titulo"
            placeholder="Ej. Resolución Administrativa N° 045/2026"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.titulo)}
            className="h-8.5 text-xs"
            {...form.register("titulo")}
          />
        </FormField>

        <div className="grid gap-3 empty:hidden sm:grid-cols-2">
          {visible.has("tipoDocumental") && (
            <div className="min-w-0">
              <FormField
                compact
                label="Tipo documental"
                htmlFor="doc-tipo"
                error={errors.tipoDocumental?.message}
                hint={selectedCatalogTipo?.descripcion ?? undefined}
              >
                <Controller
                  control={form.control}
                  name="tipoDocumental"
                  render={({ field }) => (
                    <AuthorityAutocomplete
                      kind="option"
                      id="doc-tipo"
                      className="h-8.5 text-xs"
                      placeholder="Sin especificar"
                      searchPlaceholder="Buscar por nombre o código..."
                      emptyMessage="No hay tipos documentales."
                      options={catalogTipos.map((tipo) => ({
                        value: tipo.codigo,
                        label: tipo.nombre,
                        subtitle: tipo.codigo,
                      }))}
                      value={
                        field.value === NONE_VALUE ? "" : (field.value ?? "")
                      }
                      onChange={(value) => field.onChange(value || NONE_VALUE)}
                      disabled={isSubmitting}
                    />
                  )}
                />
              </FormField>
            </div>
          )}

          {isEdit && visible.has("estado") && (
            <div className="min-w-0">
              <FormField
                compact
                label="Estado documental"
                htmlFor="doc-estado"
                error={errors.estado?.message}
              >
                <Controller
                  control={form.control}
                  name="estado"
                  render={({ field }) => (
                    <AuthorityAutocomplete
                      kind="option"
                      id="doc-estado"
                      className="h-8.5 text-xs"
                      clearable={false}
                      searchPlaceholder="Buscar estado..."
                      options={opcionesEstado}
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  )}
                />
              </FormField>
            </div>
          )}
        </div>

        {visible.has("confidencialidad") && (
          <FormField
            compact
            label="Nivel de confidencialidad"
            htmlFor="doc-confidencialidad"
          >
            <Controller
              control={form.control}
              name="confidencialidad"
              render={({ field }) => (
                <ConfidencialidadSelector
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </FormField>
        )}

        {visible.has("descripcion") && (
          <FormField
            compact
            label="Descripción / Resumen"
            htmlFor="doc-descripcion"
            error={errors.descripcion?.message}
            labelAddon={
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {descripcionLength}/2000
              </span>
            }
          >
            <textarea
              id="doc-descripcion"
              rows={2}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.descripcion)}
              placeholder="Notas breves, resumen ejecutivo o referencias del documento..."
              className={cn(
                "flex w-full resize-y rounded-md border bg-background px-2.5 py-1.5 text-xs shadow-2xs transition-colors placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
                errors.descripcion
                  ? "border-destructive focus-visible:ring-destructive"
                  : "border-input",
              )}
              {...form.register("descripcion")}
            />
          </FormField>
        )}

        {children}
      </CardContent>
    </Card>
  );
}
