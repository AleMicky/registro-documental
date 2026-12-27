import { Loader2, Plus, Save } from "lucide-react";
import { Controller } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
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
    clavesConOpciones,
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
    <form onSubmit={onSubmit} className="min-w-0 space-y-3">
      {updateMutation.isError && (
        <ErrorAlert message={getApiErrorMessage(updateMutation.error)} />
      )}

      <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge variant="outline" className="h-5 font-mono text-[11px]">
              {esquema.codigo}
            </Badge>
            <p className="min-w-0 font-mono text-sm font-semibold break-all text-primary">
              {previewCode || "—"}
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
            Guardar
          </Button>
        </div>

        <CardContent className="space-y-3 p-3">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-[minmax(0,1fr)_90px_90px_90px]">
            <div className="col-span-3 min-w-0 sm:col-span-1">
              <FormField
                label="Nombre"
                error={form.formState.errors.nombre?.message}
              >
                <Input {...form.register("nombre")} className="h-8 text-xs" />
              </FormField>
            </div>
            <FormField
              label="Separador"
              error={form.formState.errors.separador?.message}
            >
              <Input
                {...form.register("separador")}
                className="h-8 font-mono text-xs"
              />
            </FormField>
            <FormField
              label="Dígitos"
              error={form.formState.errors.digitosCorrelativo?.message}
            >
              <Input
                {...form.register("digitosCorrelativo", {
                  valueAsNumber: true,
                })}
                type="number"
                min={1}
                max={8}
                className="h-8 text-xs"
              />
            </FormField>
            <FormField
              label="Prefijo rev."
              error={form.formState.errors.prefijoRevision?.message}
            >
              <Input
                {...form.register("prefijoRevision")}
                className="h-8 font-mono text-xs uppercase"
              />
            </FormField>
          </div>

          <Controller
            control={form.control}
            name="correlativoPorCarpeta"
            render={({ field }) => (
              <label
                className="flex cursor-pointer items-center gap-2 text-xs text-foreground select-none"
                title="Reinicia la numeración en cada carpeta destino."
              >
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                Correlativo independiente por carpeta
              </label>
            )}
          />

          <div className="space-y-2 border-t border-border/60 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Segmentos ({fields.length})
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
                className="h-7 gap-1.5 text-xs"
                onClick={() =>
                  append({
                    orden: fields.length + 1,
                    tipo: "METADATO",
                    etiqueta: "Nuevo segmento",
                    valorFijo: "",
                    campoClave: "",
                    usarNombre: false,
                    formatoFecha: "AAAA",
                    usaEnCorrelativo: false,
                    obligatorio: true,
                  })
                }
              >
                <Plus className="size-3.5" />
                Agregar segmento
              </Button>
            </div>

            <p className="text-[11px] text-muted-foreground">
              {numeraPor.length > 0
                ? `Correlativo aparte por: ${numeraPor.join(" + ")}.`
                : "Un solo correlativo para todo el formato."}
            </p>

            <div className="divide-y divide-border/60 rounded-lg border border-border/70">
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
                    clavesConOpciones={clavesConOpciones}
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
