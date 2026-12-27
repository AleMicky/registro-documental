import { Loader2, Plus, Save } from "lucide-react";
import { Controller } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { type SitioEsquemaEditorCardProps } from "@/modules/repositorio/components/sitio-esquema-editor-card/SitioEsquemaEditorCardProps";
import { useSitioEsquemaEditorCardModel } from "@/modules/repositorio/hooks/sitio-esquema-editor-card/useSitioEsquemaEditorCardModel";
import { SitioEsquemaEditorCardSelect } from "@/modules/repositorio/components/sitio-esquema-editor-card/SitioEsquemaEditorCardSelect";

export function SitioEsquemaEditorCard({
  siteId,
  esquema,
}: SitioEsquemaEditorCardProps) {
  const m0 = useSitioEsquemaEditorCardModel({ siteId, esquema });
  const {
    updateMutation,
    metadataFieldOptions,
    form,
    fields,
    append,
    remove,
    swap,
    watched,
    previewCode,
    numeraPor,
    onSubmit,
  } = m0;

  return (
    <form onSubmit={onSubmit} className="min-w-0 space-y-4">
      {updateMutation.isError && (
        <ErrorAlert message={getApiErrorMessage(updateMutation.error)} />
      )}

      <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 px-4 py-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-foreground">
                {esquema.nombre}
              </h3>
              <Badge variant="outline" className="h-5 font-mono text-[11px]">
                {esquema.codigo}
              </Badge>
            </div>
            <p className="font-mono text-xs text-primary">
              Vista previa: {previewCode || "—"}
            </p>
          </div>
          <Button
            type="submit"
            size="sm"
            className="h-8 shrink-0 gap-1.5 text-xs"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            Guardar estructura
          </Button>
        </div>

        <CardContent className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="sm:col-span-2">
              <FormField
                label="Nombre del esquema"
                error={form.formState.errors.nombre?.message}
              >
                <Input {...form.register("nombre")} className="h-9 text-xs" />
              </FormField>
            </div>
            <FormField
              label="Separador"
              error={form.formState.errors.separador?.message}
            >
              <Input
                {...form.register("separador")}
                className="h-9 font-mono text-xs"
              />
            </FormField>
            <FormField
              label="Dígitos corr."
              error={form.formState.errors.digitosCorrelativo?.message}
            >
              <Input
                {...form.register("digitosCorrelativo", {
                  valueAsNumber: true,
                })}
                type="number"
                min={1}
                max={8}
                className="h-9 text-xs"
              />
            </FormField>
            <FormField
              label="Prefijo rev."
              error={form.formState.errors.prefijoRevision?.message}
            >
              <Input
                {...form.register("prefijoRevision")}
                className="h-9 font-mono text-xs uppercase"
              />
            </FormField>
          </div>

          <Controller
            control={form.control}
            name="correlativoPorCarpeta"
            render={({ field }) => (
              <label
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors select-none",
                  field.value
                    ? "border-primary/35 bg-primary/[0.04]"
                    : "border-border/80 bg-muted/25 hover:bg-muted/40",
                )}
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">
                    Correlativo independiente por carpeta
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Reinicia la numeración en cada carpeta destino donde se use
                    este esquema.
                  </p>
                </div>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />

          <div className="space-y-2.5 border-t border-border/60 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Segmentos del código ({fields.length})
                </p>
                {form.formState.errors.segmentos?.root?.message && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.segmentos.root.message}
                  </p>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7.5 gap-1.5 text-xs"
                onClick={() =>
                  append({
                    orden: fields.length + 1,
                    tipo: "METADATO",
                    etiqueta: "Nuevo segmento",
                    valorFijo: "",
                    campoClave: "",
                    usaEnCorrelativo: false,
                    obligatorio: true,
                  })
                }
              >
                <Plus className="size-3.5" />
                Agregar segmento
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              {numeraPor.length > 0
                ? `El correlativo se cuenta aparte por cada combinación de: ${numeraPor.join(" + ")}.`
                : "Un solo correlativo para todo el formato."}{" "}
              Marca "Numera aparte" para cambiarlo; una combinación nueva empieza
              en 1, así que incluye en el código lo que la distingue.
            </p>

            <div className="space-y-2">
              {fields.map((fieldItem, idx) => {
                const tipo = watched.segmentos?.[idx]?.tipo ?? fieldItem.tipo;
                return (
                  <SitioEsquemaEditorCardSelect
                    key={fieldItem.id}
                    fieldItem={fieldItem}
                    form={form}
                    idx={idx}
                    tipo={tipo}
                    metadataFieldOptions={metadataFieldOptions}
                    swap={swap}
                    fields={fields}
                    remove={remove}
                  />
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
