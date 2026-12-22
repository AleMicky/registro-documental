import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useCamposDocumentoQuery } from "../hooks/useCamposDocumento";
import {
  useCreateEsquemaCodificacionMutation,
  useDeleteEsquemaCodificacionMutation,
  useEsquemasCodificacionQuery,
  useSetEsquemaPredeterminadoMutation,
  useUpdateEsquemaCodificacionMutation,
} from "../hooks/useEsquemaCodificacion";
import {
  type EsquemaCodificacionFormValues,
  esquemaCodificacionFormSchema,
} from "../schemas/esquema-codificacion.schema";
import type { CatEsquemaCodificacionItem } from "../services/esquema-codificacion.service";
import { CompactCatalogCard } from "./CatalogosUi";

function EsquemaCodificacionEditor({
  esquema,
}: {
  esquema: CatEsquemaCodificacionItem;
}) {
  const camposQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO");
  const updateMutation = useUpdateEsquemaCodificacionMutation();

  const metadataFieldOptions = useMemo(() => {
    const base = [{ value: "proyectoCodigo", label: "Proyecto (proyectoCodigo)" }];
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

  const watchedSegmentos = useWatch({
    control: form.control,
    name: "segmentos",
  });
  const watchedSep = useWatch({ control: form.control, name: "separador" });
  const watchedDigCorr = useWatch({
    control: form.control,
    name: "digitosCorrelativo",
  });
  const watchedPrefRev = useWatch({
    control: form.control,
    name: "prefijoRevision",
  });
  const watchedDigRev = useWatch({
    control: form.control,
    name: "digitosRevision",
  });
  const watchedPorCarpeta = useWatch({
    control: form.control,
    name: "correlativoPorCarpeta",
  });

  const liveExample = useMemo(() => {
    const sep = watchedSep || "-";
    return (watchedSegmentos ?? [])
      .map((s) => {
        if (s.tipo === "PREFIJO_FIJO") return s.valorFijo || "PRE";
        if (s.tipo === "CORRELATIVO") {
          return "1".padStart(Math.max(1, watchedDigCorr || 3), "0");
        }
        if (s.tipo === "REVISION") {
          return `${watchedPrefRev || "RV"}${"0".repeat(Math.max(1, watchedDigRev || 2))}`;
        }
        return s.campoClave?.toUpperCase().slice(0, 6) || "META";
      })
      .join(sep);
  }, [
    watchedSegmentos,
    watchedSep,
    watchedDigCorr,
    watchedPrefRev,
    watchedDigRev,
  ]);

  const onSubmit = (values: EsquemaCodificacionFormValues) => {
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
        onSuccess: () =>
          toast.success(
            "Estructura de codificación guardada",
            "Todos los nuevos documentos usarán esta regla automática.",
          ),
      },
    );
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
      {updateMutation.isError && (
        <ErrorAlert message={getApiErrorMessage(updateMutation.error)} />
      )}
      {form.formState.errors.segmentos?.root?.message && (
        <ErrorAlert message={form.formState.errors.segmentos.root.message} />
      )}

      <div className="rounded-lg border border-primary/25 bg-primary/[0.03] px-3.5 py-2.5">
        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          Ejemplo de estructura resultante
        </span>
        <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
          {liveExample}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <FormField
          label="Nombre del esquema"
          error={form.formState.errors.nombre?.message}
        >
          <Input
            className="h-8 text-xs"
            disabled={updateMutation.isPending}
            {...form.register("nombre")}
          />
        </FormField>

        <FormField
          label="Separador"
          error={form.formState.errors.separador?.message}
        >
          <Input
            className="h-8 font-mono text-xs"
            disabled={updateMutation.isPending}
            {...form.register("separador")}
          />
        </FormField>

        <FormField
          label="Dígitos correlativo"
          error={form.formState.errors.digitosCorrelativo?.message}
        >
          <Input
            type="number"
            min={1}
            max={8}
            className="h-8 text-xs"
            disabled={updateMutation.isPending}
            {...form.register("digitosCorrelativo", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Prefijo revisión"
          error={form.formState.errors.prefijoRevision?.message}
        >
          <Input
            className="h-8 font-mono text-xs"
            disabled={updateMutation.isPending}
            {...form.register("prefijoRevision")}
          />
        </FormField>

        <FormField
          label="Dígitos revisión"
          error={form.formState.errors.digitosRevision?.message}
        >
          <Input
            type="number"
            min={1}
            max={4}
            className="h-8 text-xs"
            disabled={updateMutation.isPending}
            {...form.register("digitosRevision", { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
        <div className="space-y-0.5">
          <Label
            htmlFor="esq-corr-carpeta"
            className="cursor-pointer text-xs font-semibold"
          >
            Correlativo independiente por carpeta
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Si está activo, el contador (001, 002...) se reinicia por cada
            carpeta de Alfresco además de los metadatos marcados como clave.
          </p>
        </div>
        <Switch
          id="esq-corr-carpeta"
          checked={watchedPorCarpeta}
          onCheckedChange={(v) => form.setValue("correlativoPorCarpeta", v)}
          disabled={updateMutation.isPending}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Segmentos ordenados del código
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-[11px]"
            onClick={() =>
              append({
                orden: fields.length + 1,
                tipo: "METADATO",
                etiqueta: "Nuevo segmento",
                valorFijo: "",
                campoClave: "",
                usaEnCorrelativo: true,
                obligatorio: true,
              })
            }
          >
            <Plus className="size-3" />
            Agregar segmento
          </Button>
        </div>

        <div className="space-y-2">
          {fields.map((field, index) => {
            const seg = watchedSegmentos?.[index];
            return (
              <div
                key={field.id}
                className="grid items-center gap-2 rounded-lg border border-border/70 bg-muted/20 p-2.5 sm:grid-cols-[auto_130px_1fr_1fr_auto_auto]"
              >
                <div className="flex items-center gap-0.5">
                  <Badge variant="outline" className="h-6 font-mono text-[10px]">
                    {index + 1}
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === 0}
                    onClick={() => swap(index, index - 1)}
                    aria-label="Subir"
                  >
                    <ArrowUp className="size-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === fields.length - 1}
                    onClick={() => swap(index, index + 1)}
                    aria-label="Bajar"
                  >
                    <ArrowDown className="size-3" />
                  </Button>
                </div>

                <Controller
                  control={form.control}
                  name={`segmentos.${index}.tipo`}
                  render={({ field: f }) => (
                    <Select value={f.value} onValueChange={f.onChange}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PREFIJO_FIJO">Prefijo fijo</SelectItem>
                        <SelectItem value="METADATO">Metadato</SelectItem>
                        <SelectItem value="CORRELATIVO">Correlativo</SelectItem>
                        <SelectItem value="REVISION">Revisión</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />

                <Input
                  className="h-8 text-xs"
                  placeholder="Etiqueta"
                  {...form.register(`segmentos.${index}.etiqueta`)}
                />

                {seg?.tipo === "PREFIJO_FIJO" ? (
                  <Input
                    className="h-8 font-mono text-xs"
                    placeholder="Valor fijo (ej. EC)"
                    {...form.register(`segmentos.${index}.valorFijo`)}
                  />
                ) : seg?.tipo === "METADATO" ? (
                  <Controller
                    control={form.control}
                    name={`segmentos.${index}.campoClave`}
                    render={({ field: f }) => (
                      <Select value={f.value} onValueChange={f.onChange}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="Elegir campo..." />
                        </SelectTrigger>
                        <SelectContent>
                          {metadataFieldOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                ) : (
                  <span className="text-[11px] text-muted-foreground">
                    Generado automáticamente
                  </span>
                )}

                {seg?.tipo === "METADATO" ? (
                  <div className="flex items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px]">
                      <Controller
                        control={form.control}
                        name={`segmentos.${index}.usaEnCorrelativo`}
                        render={({ field: f }) => (
                          <Checkbox
                            checked={f.value}
                            onCheckedChange={(v) => f.onChange(v === true)}
                          />
                        )}
                      />
                      <span>Clave corr.</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px]">
                      <Controller
                        control={form.control}
                        name={`segmentos.${index}.obligatorio`}
                        render={({ field: f }) => (
                          <Checkbox
                            checked={f.value}
                            onCheckedChange={(v) => f.onChange(v === true)}
                          />
                        )}
                      />
                      <span>Oblig.</span>
                    </label>
                  </div>
                ) : (
                  <span />
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  className="size-7 border-destructive/30 text-destructive hover:bg-destructive/10"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 1}
                  aria-label="Quitar segmento"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          Guardar estructura de codificación
        </Button>
      </div>
    </form>
  );
}

export function EsquemaCodificacionTab() {
  const query = useEsquemasCodificacionQuery(true);
  const createMutation = useCreateEsquemaCodificacionMutation();
  const setPredMutation = useSetEsquemaPredeterminadoMutation();
  const deleteMutation = useDeleteEsquemaCodificacionMutation();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (query.isError) {
    return <ErrorAlert message={getApiErrorMessage(query.error)} />;
  }

  const esquemas = query.data ?? [];
  const activeEsquema =
    esquemas.find((e) => e.id === selectedId) ??
    esquemas.find((e) => e.esPredeterminado) ??
    esquemas[0] ??
    null;

  if (!activeEsquema) {
    return (
      <ErrorAlert message="No se encontró un esquema de codificación activo en la base de datos." />
    );
  }

  const handleCreateScheme = () => {
    const seq = esquemas.length + 1;
    createMutation.mutate(
      {
        codigo: `ESQUEMA_${seq}_${Date.now().toString().slice(-4)}`,
        nombre: `Esquema personalizado ${seq}`,
        separador: "-",
        digitosCorrelativo: 3,
        prefijoRevision: "RV",
        digitosRevision: 2,
        correlativoPorCarpeta: true,
        segmentos: [
          {
            orden: 1,
            tipo: "METADATO",
            etiqueta: "Tipo documental",
            campoClave: "tipoDocumental",
            usaEnCorrelativo: true,
            obligatorio: true,
          },
          {
            orden: 2,
            tipo: "CORRELATIVO",
            etiqueta: "Correlativo",
            usaEnCorrelativo: false,
            obligatorio: true,
          },
          {
            orden: 3,
            tipo: "REVISION",
            etiqueta: "Revisión",
            usaEnCorrelativo: false,
            obligatorio: true,
          },
        ],
      },
      {
        onSuccess: (created) => {
          setSelectedId(created.id);
          toast.success(
            "Nuevo esquema creado",
            `Puedes editar los segmentos de "${created.nombre}" y asignarlo a cualquier carpeta.`,
          );
        },
        onError: (err) =>
          toast.error("No se pudo crear el esquema", getApiErrorMessage(err)),
      },
    );
  };

  return (
    <CompactCatalogCard
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              Estructuras de Codificación Automática
            </p>
            <p className="text-[11px] text-muted-foreground">
              Crea múltiples esquemas y asígnalos opcionalmente por carpeta en
              Repositorio → Metadatos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={activeEsquema.id}
              onValueChange={setSelectedId}
            >
              <SelectTrigger className="h-8 w-56 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {esquemas.map((esq) => (
                  <SelectItem key={esq.id} value={esq.id}>
                    {esq.nombre}
                    {esq.esPredeterminado ? " (Predeterminado)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 text-xs"
              onClick={handleCreateScheme}
              disabled={createMutation.isPending}
            >
              <Plus className="size-3.5" />
              Nuevo esquema
            </Button>

            {!activeEsquema.esPredeterminado && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 text-xs"
                  onClick={() =>
                    setPredMutation.mutate(activeEsquema.id, {
                      onSuccess: () =>
                        toast.success(
                          "Esquema predeterminado actualizado",
                          `"${activeEsquema.nombre}" es ahora el esquema global.`,
                        ),
                    })
                  }
                  disabled={setPredMutation.isPending}
                >
                  <Star className="size-3.5" />
                  Predeterminado
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  className="size-8 border-destructive/30 text-destructive hover:bg-destructive/10"
                  onClick={() => setConfirmDeleteOpen(true)}
                  disabled={deleteMutation.isPending}
                  aria-label="Eliminar esquema"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      <EsquemaCodificacionEditor
        key={activeEsquema.id}
        esquema={activeEsquema}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="¿Eliminar esquema de codificación?"
        description={`Se eliminará "${activeEsquema.nombre}". Las carpetas que lo usaban volverán al esquema predeterminado global.`}
        confirmLabel="Eliminar esquema"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          deleteMutation.mutate(activeEsquema.id, {
            onSuccess: () => {
              setConfirmDeleteOpen(false);
              setSelectedId(null);
              toast.success("Esquema eliminado");
            },
            onError: (err) => {
              setConfirmDeleteOpen(false);
              toast.error("No se pudo eliminar", getApiErrorMessage(err));
            },
          });
        }}
      />
    </CompactCatalogCard>
  );
}
