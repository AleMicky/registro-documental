import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  type CatEsquemaCodificacionItem,
  type EsquemaCodificacionFormValues,
  esquemaCodificacionFormSchema,
  useCamposDocumentoQuery,
  useUpdateEsquemaCodificacionMutation,
} from "@/modules/catalogos";

interface SitioEsquemaEditorCardProps {
  esquema: CatEsquemaCodificacionItem;
}

export function SitioEsquemaEditorCard({
  esquema,
}: SitioEsquemaEditorCardProps) {
  const camposQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO");
  const updateMutation = useUpdateEsquemaCodificacionMutation();

  const metadataFieldOptions = useMemo(() => {
    const base = [
      { value: "proyectoCodigo", label: "Proyecto (proyectoCodigo)" },
    ];
    for (const c of camposQuery.data ?? []) {
      base.push({ value: c.clave, label: `${c.etiqueta} (${c.clave})` });
    }
    return base;
  }, [camposQuery.data]);

  const form = useForm<EsquemaCodificacionFormValues>({
    resolver: zodResolver(esquemaCodificacionFormSchema),
    defaultValues: {
      nombre: esquema.nombre,
      separador: esquema.separador,
      digitosCorrelativo: esquema.digitosCorrelativo,
      prefijoRevision: esquema.prefijoRevision,
      digitosRevision: esquema.digitosRevision,
      correlativoPorCarpeta: esquema.correlativoPorCarpeta,
      segmentos: [...esquema.segmentos]
        .sort((a, b) => a.orden - b.orden)
        .map((s) => ({
          orden: s.orden,
          tipo: s.tipo,
          etiqueta: s.etiqueta,
          valorFijo: s.valorFijo ?? "",
          campoClave: s.campoClave ?? "",
          usaEnCorrelativo: s.usaEnCorrelativo,
          obligatorio: s.obligatorio,
        })),
    },
  });

  const { fields, append, remove, swap } = useFieldArray({
    control: form.control,
    name: "segmentos",
  });

  const watched = useWatch({ control: form.control });

  const previewCode = useMemo(() => {
    const sep = watched.separador || "-";
    const corr = "0".repeat(Math.max(1, (watched.digitosCorrelativo ?? 3) - 1)) + "1";
    const rev = `${watched.prefijoRevision || "RV"}${"0".repeat(watched.digitosRevision ?? 2)}`;
    return (watched.segmentos ?? [])
      .map((seg) => {
        if (seg.tipo === "PREFIJO_FIJO") return (seg.valorFijo || "PRE").toUpperCase();
        if (seg.tipo === "CORRELATIVO") return corr;
        if (seg.tipo === "REVISION") return rev;
        return (seg.campoClave || "CAMPO").slice(0, 6).toUpperCase();
      })
      .join(sep);
  }, [watched]);

  const onSubmit = form.handleSubmit((values) => {
    updateMutation.mutate(
      {
        id: esquema.id,
        payload: {
          nombre: values.nombre,
          separador: values.separador,
          digitosCorrelativo: values.digitosCorrelativo,
          prefijoRevision: values.prefijoRevision,
          digitosRevision: values.digitosRevision,
          correlativoPorCarpeta: values.correlativoPorCarpeta,
          segmentos: values.segmentos.map((s, idx) => ({
            orden: idx + 1,
            tipo: s.tipo,
            etiqueta: s.etiqueta,
            valorFijo: s.tipo === "PREFIJO_FIJO" ? s.valorFijo : null,
            campoClave: s.tipo === "METADATO" ? s.campoClave : null,
            usaEnCorrelativo: s.tipo === "METADATO" ? s.usaEnCorrelativo : false,
            obligatorio: s.obligatorio,
          })),
        },
      },
      {
        onSuccess: () => {
          toast.success("Estructura de código actualizada", values.nombre);
        },
      },
    );
  });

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
              <Badge variant="outline" className="h-5 font-mono text-[10px]">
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
                {...form.register("digitosCorrelativo", { valueAsNumber: true })}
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
                  <p className="text-[11px] text-muted-foreground">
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

            <div className="space-y-2">
              {fields.map((fieldItem, idx) => {
                const tipo = watched.segmentos?.[idx]?.tipo ?? fieldItem.tipo;
                return (
                  <div
                    key={fieldItem.id}
                    className="grid items-end gap-2.5 rounded-lg border border-border/75 bg-muted/15 p-3 lg:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)_auto]"
                  >
                    <FormField label="Tipo">
                      <Controller
                        control={form.control}
                        name={`segmentos.${idx}.tipo`}
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="h-9 w-full text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PREFIJO_FIJO" className="text-xs">
                                Prefijo fijo
                              </SelectItem>
                              <SelectItem value="METADATO" className="text-xs">
                                Metadato
                              </SelectItem>
                              <SelectItem value="CORRELATIVO" className="text-xs">
                                Correlativo
                              </SelectItem>
                              <SelectItem value="REVISION" className="text-xs">
                                Revisión
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </FormField>

                    <FormField label="Etiqueta">
                      <Input
                        {...form.register(`segmentos.${idx}.etiqueta`)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    {tipo === "PREFIJO_FIJO" ? (
                      <FormField label="Valor fijo">
                        <Input
                          {...form.register(`segmentos.${idx}.valorFijo`)}
                          placeholder="Ej. EC"
                          className="h-9 font-mono text-xs uppercase"
                        />
                      </FormField>
                    ) : tipo === "METADATO" ? (
                      <FormField label="Campo metadato">
                        <Controller
                          control={form.control}
                          name={`segmentos.${idx}.campoClave`}
                          render={({ field }) => (
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="h-9 w-full text-xs">
                                <SelectValue placeholder="Seleccionar campo..." />
                              </SelectTrigger>
                              <SelectContent>
                                {metadataFieldOptions.map((opt) => (
                                  <SelectItem
                                    key={opt.value}
                                    value={opt.value}
                                    className="text-xs"
                                  >
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </FormField>
                    ) : (
                      <div className="flex h-9 items-center text-xs text-muted-foreground">
                        {tipo === "CORRELATIVO"
                          ? "Secuencia automática"
                          : "Revisión automática"}
                      </div>
                    )}

                    <div className="flex h-9 items-center gap-1.5">
                      {tipo === "METADATO" && (
                        <Controller
                          control={form.control}
                          name={`segmentos.${idx}.usaEnCorrelativo`}
                          render={({ field }) => (
                            <label className="mr-1 flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={(v) => field.onChange(Boolean(v))}
                              />
                              <span>Clave</span>
                            </label>
                          )}
                        />
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        disabled={idx === 0}
                        onClick={() => swap(idx, idx - 1)}
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        disabled={idx === fields.length - 1}
                        onClick={() => swap(idx, idx + 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        disabled={fields.length <= 1}
                        onClick={() => remove(idx)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
