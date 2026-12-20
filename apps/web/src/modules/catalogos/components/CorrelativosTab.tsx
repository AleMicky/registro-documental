import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Hash,
  Infinity as InfinityIcon,
  Loader2,
  Pencil,
  Plus,
  Power,
  RotateCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  FormField,
  SearchInput,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useAjustarContadorCorrelativoMutation,
  useAreasQuery,
  useCorrelativosSeriesQuery,
  useCreateCorrelativoSerieMutation,
  useDeleteCorrelativoSerieMutation,
  useTiposDocumentalesQuery,
  useUpdateCorrelativoSerieMutation,
} from "../hooks/useCatalogos";
import {
  type AjustarContadorFormValues,
  ajustarContadorFormSchema,
  type CorrelativoSerieFormValues,
  correlativoSerieFormSchema,
} from "../schemas/catalogos.schema";
import {
  type CatArea,
  type CatCorrelativoSerie,
  type CatTipoDocumental,
  CORRELATIVO_ENTIDAD_LABELS,
  CORRELATIVO_REINICIO_LABELS,
  type CorrelativoEntidad,
} from "../types/catalogos.types";
import {
  type ActiveStatusFilter,
  CatalogStatusBadge,
  COMPACT_SEARCH_CLASS,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  FormSection,
  StatusFilterPills,
  SwitchCard,
} from "./CatalogosUi";

const ANY_VALUE = "__ANY__";
const CURRENT_YEAR = new Date().getFullYear();

type EntityFilter = "ALL" | CorrelativoEntidad;

const FORMAT_TOKENS: Array<{ token: string; hint: string }> = [
  { token: "{PREFIJO}", hint: "Prefijo configurado" },
  { token: "{SIGLA}", hint: "Sigla del área" },
  { token: "{ANIO}", hint: "Año (4 dígitos)" },
  { token: "{MES}", hint: "Mes (01-12)" },
  { token: "{SEQ:4}", hint: "Secuencia 4 dígitos" },
];

const FORMAT_PRESETS: Array<{ label: string; format: string }> = [
  { label: "Estándar anual", format: "{PREFIJO}-{ANIO}-{SEQ:4}" },
  { label: "Con sigla", format: "{PREFIJO}-{SIGLA}-{ANIO}-{SEQ:4}" },
  { label: "Mensual", format: "{PREFIJO}-{ANIO}{MES}-{SEQ:4}" },
  { label: "Continuo", format: "{PREFIJO}-{SEQ:5}" },
];

function renderLocalPreview(
  formato: string,
  prefijo: string,
  sigla: string,
  seq: number,
): string {
  const now = new Date();
  const mes = String(now.getMonth() + 1).padStart(2, "0");
  return formato
    .replace(/\{PREFIJO\}/g, (prefijo || "DOC").trim().toUpperCase())
    .replace(/\{SIGLA\}/g, sigla.trim().toUpperCase())
    .replace(/\{ANIO\}/g, String(now.getFullYear()))
    .replace(/\{MES\}/g, mes)
    .replace(/\{SEQ(?::([2-8]))?\}/g, (_m, d?: string) =>
      String(seq).padStart(d ? Number(d) : 4, "0"),
    )
    .replace(/-{2,}/g, "-")
    .replace(/\/{2,}/g, "/")
    .replace(/^-+|-+$/g, "")
    .replace(/^\/+|\/+$/g, "");
}

function CorrelativoSerieFormBody({
  serie,
  tipos,
  areas,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  serie: CatCorrelativoSerie | null;
  tipos: CatTipoDocumental[];
  areas: CatArea[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: CorrelativoSerieFormValues) => void;
}) {
  const isEditing = Boolean(serie);
  const form = useForm<CorrelativoSerieFormValues>({
    resolver: zodResolver(correlativoSerieFormSchema),
    defaultValues: {
      nombre: serie?.nombre ?? "",
      entidad: serie?.entidad ?? "DOCUMENTO",
      tipoDocumentalId: serie?.tipoDocumentalId ?? ANY_VALUE,
      areaId: serie?.areaId ?? ANY_VALUE,
      prefijo: serie?.prefijo ?? "",
      formato: serie?.formato ?? "{PREFIJO}-{ANIO}-{SEQ:4}",
      reinicio: serie?.reinicio ?? "ANUAL",
      numeroInicial: String(serie?.numeroInicial ?? 1),
      autoAsignar: serie?.autoAsignar ?? true,
      permitirManual: serie?.permitirManual ?? true,
      activo: serie?.activo ?? true,
    },
  });

  const watchedEntidad = useWatch({ control: form.control, name: "entidad" });
  const watchedFormato = useWatch({ control: form.control, name: "formato" });
  const watchedPrefijo = useWatch({ control: form.control, name: "prefijo" });
  const watchedAreaId = useWatch({ control: form.control, name: "areaId" });
  const watchedNumInicial = useWatch({
    control: form.control,
    name: "numeroInicial",
  });

  const selectedArea = areas.find((a) => a.id === watchedAreaId);
  const previewSeq = serie
    ? serie.proximoNumero
    : Number(watchedNumInicial) || 1;
  const livePreview = renderLocalPreview(
    watchedFormato || "{PREFIJO}-{ANIO}-{SEQ:4}",
    watchedPrefijo || "DOC",
    selectedArea?.sigla ?? "AREA",
    previewSeq,
  );

  const appendToken = (token: string) => {
    const current = form.getValues("formato").trim();
    const next = current ? `${current}-${token}` : token;
    form.setValue("formato", next, { shouldValidate: true });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title="Identificación y ámbito">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Nombre de la serie"
            htmlFor="corr-nombre"
            required
            error={form.formState.errors.nombre?.message}
          >
            <Input
              id="corr-nombre"
              placeholder="Ej. Resoluciones Gerencia Legal"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("nombre")}
            />
          </FormField>

          <FormField
            label="Entidad"
            required
            error={form.formState.errors.entidad?.message}
          >
            <Controller
              control={form.control}
              name="entidad"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isEditing || isSubmitting}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DOCUMENTO">Documento</SelectItem>
                    <SelectItem value="EXPEDIENTE">Expediente</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          {watchedEntidad === "DOCUMENTO" && (
            <FormField label="Tipo documental">
              <Controller
                control={form.control}
                name="tipoDocumentalId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val);
                      if (!isEditing && !form.getValues("prefijo").trim()) {
                        const found = tipos.find((t) => t.id === val);
                        if (found) {
                          form.setValue(
                            "prefijo",
                            found.prefijoCodigo || found.codigo.slice(0, 4),
                          );
                        }
                      }
                    }}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ANY_VALUE}>
                        Todos los tipos (genérica)
                      </SelectItem>
                      {tipos.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nombre} ({t.codigo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          )}

          <FormField label="Área / Gerencia">
            <Controller
              control={form.control}
              name="areaId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANY_VALUE}>
                      Todas las áreas (institucional)
                    </SelectItem>
                    {areas.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.nombre}
                        {a.sigla ? ` (${a.sigla})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Formato y secuencia">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField
            label="Prefijo"
            htmlFor="corr-prefijo"
            required
            error={form.formState.errors.prefijo?.message}
          >
            <Input
              id="corr-prefijo"
              placeholder="RES"
              className="h-9 font-mono text-xs uppercase"
              disabled={isSubmitting}
              {...form.register("prefijo")}
            />
          </FormField>

          <FormField
            label="Reinicio"
            error={form.formState.errors.reinicio?.message}
          >
            <Controller
              control={form.control}
              name="reinicio"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ANUAL">Anual (por gestión)</SelectItem>
                    <SelectItem value="CONTINUO">Continuo</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField
            label="N° inicial"
            htmlFor="corr-inicial"
            error={form.formState.errors.numeroInicial?.message}
          >
            <Input
              id="corr-inicial"
              type="number"
              min={1}
              max={9999999}
              className="h-9"
              disabled={isSubmitting}
              {...form.register("numeroInicial")}
            />
          </FormField>
        </div>

        <div className="space-y-2 rounded-lg border border-border/80 bg-muted/20 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Sparkles className="size-3 text-primary" />
              Vista previa
            </span>
            <Badge
              variant="secondary"
              className="h-5 border border-primary/20 bg-background px-2 font-mono text-[11px] font-semibold text-foreground"
            >
              {livePreview || "—"}
            </Badge>
          </div>

          <FormField
            label="Plantilla de formato"
            htmlFor="corr-formato"
            required
            error={form.formState.errors.formato?.message}
          >
            <Input
              id="corr-formato"
              placeholder="{PREFIJO}-{ANIO}-{SEQ:4}"
              className="h-8 bg-background font-mono text-xs"
              disabled={isSubmitting}
              {...form.register("formato")}
            />
          </FormField>

          <div className="flex flex-wrap items-center gap-1">
            {FORMAT_TOKENS.map(({ token, hint }) => (
              <Button
                key={token}
                type="button"
                size="sm"
                variant="outline"
                title={hint}
                className="h-6 bg-background px-1.5 font-mono text-[10px]"
                onClick={() => appendToken(token)}
                disabled={isSubmitting}
              >
                {token}
              </Button>
            ))}
            <span className="mx-1 text-border">|</span>
            {FORMAT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  form.setValue("formato", preset.format, {
                    shouldValidate: true,
                  })
                }
                className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </FormSection>

      <FormSection title="Reglas">
        <div className="grid gap-2 sm:grid-cols-3">
          <Controller
            control={form.control}
            name="autoAsignar"
            render={({ field }) => (
              <SwitchCard
                id="corr-auto"
                title="Auto-asignar"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            control={form.control}
            name="permitirManual"
            render={({ field }) => (
              <SwitchCard
                id="corr-manual"
                title="Permite manual"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <SwitchCard
                id="corr-activo"
                title="Serie activa"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
      </FormSection>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
          {isEditing ? "Guardar cambios" : "Crear serie"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function AjustarContadorFormBody({
  serie,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  serie: CatCorrelativoSerie;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: AjustarContadorFormValues) => void;
}) {
  const form = useForm<AjustarContadorFormValues>({
    resolver: zodResolver(ajustarContadorFormSchema),
    defaultValues: {
      ultimoNumero: String(serie.ultimoNumero),
      periodo:
        serie.reinicio === "ANUAL"
          ? String(serie.periodoActual || CURRENT_YEAR)
          : "",
    },
  });

  const watchedUltimo = useWatch({
    control: form.control,
    name: "ultimoNumero",
  });
  const parsedUltimo = Number(watchedUltimo || 0);
  const nextSeq = parsedUltimo + 1;
  const preview = renderLocalPreview(
    serie.formato,
    serie.prefijo,
    serie.area?.sigla ?? "",
    nextSeq,
  );
  const isLowering =
    !Number.isNaN(parsedUltimo) && parsedUltimo < serie.ultimoNumero;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-3.5"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          label="Último número emitido"
          htmlFor="adj-ultimo"
          required
          error={form.formState.errors.ultimoNumero?.message}
        >
          <Input
            id="adj-ultimo"
            type="number"
            min={0}
            max={9999999}
            className="h-9"
            disabled={isSubmitting}
            {...form.register("ultimoNumero")}
          />
        </FormField>

        {serie.reinicio === "ANUAL" && (
          <FormField
            label="Gestión / Año"
            htmlFor="adj-periodo"
            error={form.formState.errors.periodo?.message}
          >
            <Input
              id="adj-periodo"
              type="number"
              min={2000}
              max={2100}
              className="h-9"
              disabled={isSubmitting}
              {...form.register("periodo")}
            />
          </FormField>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/30 px-3 py-2 text-xs">
        <code className="font-mono text-muted-foreground">
          {serie.proximoCodigo}
        </code>
        <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
        <Badge
          variant="secondary"
          className="border border-primary/20 bg-background font-mono text-xs font-semibold"
        >
          {preview}
        </Badge>
      </div>

      {isLowering && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Valor menor al último emitido ({serie.ultimoNumero}). Verifica que
            no genere códigos duplicados.
          </span>
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
          Aplicar ajuste
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CorrelativosTab() {
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState<EntityFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CatCorrelativoSerie | null>(null);
  const [adjusting, setAdjusting] = useState<CatCorrelativoSerie | null>(null);
  const [deleting, setDeleting] = useState<CatCorrelativoSerie | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const seriesQuery = useCorrelativosSeriesQuery();
  const tiposQuery = useTiposDocumentalesQuery(false);
  const areasQuery = useAreasQuery(false);

  const createMutation = useCreateCorrelativoSerieMutation();
  const updateMutation = useUpdateCorrelativoSerieMutation();
  const adjustMutation = useAjustarContadorCorrelativoMutation();
  const deleteMutation = useDeleteCorrelativoSerieMutation();

  const series = useMemo(() => seriesQuery.data ?? [], [seriesQuery.data]);
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const areas = useMemo(() => areasQuery.data ?? [], [areasQuery.data]);

  const entitySeries = useMemo(() => {
    if (entityFilter === "ALL") return series;
    return series.filter((s) => s.entidad === entityFilter);
  }, [series, entityFilter]);

  const activeCount = useMemo(
    () => entitySeries.filter((s) => s.activo).length,
    [entitySeries],
  );
  const inactiveCount = entitySeries.length - activeCount;

  const filteredSeries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entitySeries.filter((serie) => {
      if (statusFilter === "ACTIVE" && !serie.activo) return false;
      if (statusFilter === "INACTIVE" && serie.activo) return false;
      if (!q) return true;
      return (
        serie.nombre.toLowerCase().includes(q) ||
        serie.formato.toLowerCase().includes(q) ||
        serie.proximoCodigo.toLowerCase().includes(q) ||
        (serie.tipoDocumental?.nombre ?? "").toLowerCase().includes(q) ||
        (serie.area?.nombre ?? "").toLowerCase().includes(q)
      );
    });
  }, [entitySeries, search, statusFilter]);

  const handleOpenCreate = useCallback(() => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  }, []);

  const handleOpenEdit = useCallback((serie: CatCorrelativoSerie) => {
    setEditing(serie);
    setFormError(null);
    setDialogOpen(true);
  }, []);

  const handleCopyCode = useCallback(async (serie: CatCorrelativoSerie) => {
    try {
      await navigator.clipboard.writeText(serie.proximoCodigo);
      setCopiedId(serie.id);
      toast.success("Código copiado", serie.proximoCodigo);
      setTimeout(
        () => setCopiedId((prev) => (prev === serie.id ? null : prev)),
        1800,
      );
    } catch {
      toast.error("No se pudo copiar");
    }
  }, []);

  const handleToggleActive = useCallback(
    (serie: CatCorrelativoSerie) => {
      setTogglingId(serie.id);
      const nextActive = !serie.activo;
      updateMutation.mutate(
        { id: serie.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Serie activada" : "Serie desactivada",
              serie.nombre,
            );
          },
          onError: (err) => {
            toast.error("No se pudo actualizar", getApiErrorMessage(err));
          },
          onSettled: () => setTogglingId(null),
        },
      );
    },
    [updateMutation],
  );

  const handleSubmit = (values: CorrelativoSerieFormValues) => {
    setFormError(null);
    const tipoDocumentalId =
      values.entidad === "EXPEDIENTE" || values.tipoDocumentalId === ANY_VALUE
        ? null
        : values.tipoDocumentalId;
    const areaId = values.areaId === ANY_VALUE ? null : values.areaId;
    const numeroInicial = Number(values.numeroInicial) || 1;

    if (editing) {
      updateMutation.mutate(
        {
          id: editing.id,
          payload: {
            nombre: values.nombre,
            tipoDocumentalId,
            areaId,
            prefijo: values.prefijo.toUpperCase(),
            formato: values.formato,
            reinicio: values.reinicio,
            numeroInicial,
            autoAsignar: values.autoAsignar,
            permitirManual: values.permitirManual,
            activo: values.activo,
          },
        },
        {
          onSuccess: () => {
            setDialogOpen(false);
            toast.success("Serie actualizada", values.nombre);
          },
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    } else {
      createMutation.mutate(
        {
          nombre: values.nombre,
          entidad: values.entidad,
          tipoDocumentalId,
          areaId,
          prefijo: values.prefijo.toUpperCase(),
          formato: values.formato,
          reinicio: values.reinicio,
          numeroInicial,
          autoAsignar: values.autoAsignar,
          permitirManual: values.permitirManual,
          activo: values.activo,
        },
        {
          onSuccess: () => {
            setDialogOpen(false);
            toast.success("Serie creada", values.nombre);
          },
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    }
  };

  const handleAdjust = (values: AjustarContadorFormValues) => {
    if (!adjusting) return;
    setAdjustError(null);
    const targetName = adjusting.nombre;
    adjustMutation.mutate(
      {
        id: adjusting.id,
        payload: {
          ultimoNumero: Number(values.ultimoNumero),
          periodo: values.periodo ? Number(values.periodo) : undefined,
        },
      },
      {
        onSuccess: () => {
          setAdjusting(null);
          toast.success(
            "Contador ajustado",
            `${targetName} → ${values.ultimoNumero}`,
          );
        },
        onError: (err) => setAdjustError(getApiErrorMessage(err)),
      },
    );
  };

  const handleDelete = () => {
    if (!deleting) return;
    const targetName = deleting.nombre;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Serie eliminada", targetName);
        setDeleting(null);
      },
      onError: (err) => {
        toast.error("Error al eliminar serie", getApiErrorMessage(err));
        setDeleting(null);
      },
    });
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const columns = useMemo<DataTableColumnDef<CatCorrelativoSerie>[]>(
    () => [
      {
        id: "serie",
        accessorFn: (serie) =>
          [
            serie.nombre,
            CORRELATIVO_ENTIDAD_LABELS[serie.entidad],
            serie.tipoDocumental?.nombre,
            serie.area?.nombre,
          ]
            .filter(Boolean)
            .join(" "),
        meta: { label: "Serie / Ámbito" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Serie / Ámbito" />
        ),
        cell: ({ row }) => {
          const serie = row.original;
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  serie.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <Hash className="size-3" />
              </div>
              <div className="min-w-0">
                <div className="font-medium text-foreground">{serie.nombre}</div>
                <div className="flex flex-wrap items-center gap-1">
                  <Badge
                    variant="outline"
                    className="h-4 border-primary/25 bg-primary/8 px-1 text-[9px] font-medium text-primary"
                  >
                    {CORRELATIVO_ENTIDAD_LABELS[serie.entidad]}
                  </Badge>
                  {serie.tipoDocumental && (
                    <Badge variant="secondary" className="h-4 px-1 text-[9px]">
                      {serie.tipoDocumental.nombre}
                    </Badge>
                  )}
                  {serie.area && (
                    <Badge variant="secondary" className="h-4 px-1 text-[9px]">
                      {serie.area.nombre}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "formato",
        meta: { label: "Formato" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Formato" />
        ),
        cell: ({ row }) => (
          <code className="rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
            {row.original.formato}
          </code>
        ),
      },
      {
        accessorKey: "reinicio",
        meta: { label: "Reinicio" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Reinicio" />
        ),
        cell: ({ row }) => {
          const serie = row.original;
          return (
            <span className="inline-flex items-center gap-1 text-[11px]">
              {serie.reinicio === "ANUAL" ? (
                <Calendar className="size-3 text-muted-foreground" />
              ) : (
                <InfinityIcon className="size-3 text-muted-foreground" />
              )}
              <span>
                {serie.reinicio === "ANUAL"
                  ? `Anual (${serie.periodoActual})`
                  : CORRELATIVO_REINICIO_LABELS[serie.reinicio]}
              </span>
            </span>
          );
        },
      },
      {
        accessorKey: "ultimoNumero",
        meta: { label: "Próximo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Próximo" />
        ),
        cell: ({ row }) => {
          const serie = row.original;
          const isCopied = copiedId === serie.id;
          return (
            <div className="inline-flex items-center gap-1.5">
              <Badge
                variant="secondary"
                className="h-5 font-mono text-[11px] font-semibold"
              >
                {serie.proximoCodigo}
              </Badge>
              <button
                type="button"
                onClick={() => void handleCopyCode(serie)}
                title="Copiar próximo código"
                aria-label="Copiar próximo código"
                className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {isCopied ? (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
              <span className="text-[10px] text-muted-foreground tabular-nums">
                ({serie.ultimoNumero})
              </span>
            </div>
          );
        },
      },
      {
        id: "reglas",
        accessorFn: (serie) =>
          `${serie.autoAsignar ? "Auto" : ""} ${serie.permitirManual ? "Manual" : "Solo auto"}`,
        meta: { label: "Reglas" },
        header: "Reglas",
        cell: ({ row }) => {
          const serie = row.original;
          return (
            <div className="flex flex-wrap gap-1">
              {serie.autoAsignar && (
                <Badge
                  variant="outline"
                  className="h-4.5 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
                >
                  Auto
                </Badge>
              )}
              <Badge
                variant="outline"
                className={
                  serie.permitirManual
                    ? "h-4.5 px-1.5 text-[10px] font-medium"
                    : "h-4.5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                }
              >
                {serie.permitirManual ? "Manual" : "Solo auto"}
              </Badge>
            </div>
          );
        },
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <CatalogStatusBadge
            active={row.original.activo}
            activeLabel="Activa"
            inactiveLabel="Inactiva"
          />
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          headerClassName: "w-28 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const serie = row.original;
          const isToggling = togglingId === serie.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Ajustar contador"
                icon={<RotateCw className="size-3.5" />}
                onClick={() => {
                  setAdjustError(null);
                  setAdjusting(serie);
                }}
              />
              <ActionIconButton
                label={serie.activo ? "Desactivar serie" : "Activar serie"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(serie)}
              />
              <ActionIconButton
                label="Editar serie"
                icon={<Pencil className="size-3.5" />}
                onClick={() => handleOpenEdit(serie)}
              />
              <ActionIconButton
                label="Eliminar serie"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(serie)}
              />
            </div>
          );
        },
      },
    ],
    [copiedId, handleCopyCode, handleOpenEdit, handleToggleActive, togglingId],
  );

  const hasFilters =
    search.trim().length > 0 ||
    entityFilter !== "ALL" ||
    statusFilter !== "ALL";

  return (
    <div className="space-y-3">
      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar serie, formato o ámbito..."
                className={COMPACT_SEARCH_CLASS}
              />
              <Select
                value={entityFilter}
                onValueChange={(v) => setEntityFilter(v as EntityFilter)}
              >
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todas entidades</SelectItem>
                  <SelectItem value="DOCUMENTO">Documentos</SelectItem>
                  <SelectItem value="EXPEDIENTE">Expedientes</SelectItem>
                </SelectContent>
              </Select>
              <StatusFilterPills
                value={statusFilter}
                onChange={setStatusFilter}
                totalCount={entitySeries.length}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
                labels={{
                  all: "Todas",
                  active: "Activas",
                  inactive: "Inactivas",
                }}
              />
            </div>
            <Button
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleOpenCreate}
            >
              <Plus className="size-3.5" />
              Nueva serie
            </Button>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={filteredSeries}
          getRowId={(serie) => serie.id}
          isLoading={seriesQuery.isLoading}
          errorMessage={
            seriesQuery.isError ? getApiErrorMessage(seriesQuery.error) : null
          }
          showColumnToggle={false}
          tableClassName={COMPACT_TABLE_CLASS}
          emptyState={
            hasFilters && series.length > 0 ? (
              <EmptyState
                icon={<Hash className="size-6" />}
                title="Sin series coincidentes"
                description="Ajusta la búsqueda o los filtros activos."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setSearch("");
                      setEntityFilter("ALL");
                      setStatusFilter("ALL");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Hash className="size-6" />}
                title="Sin series correlativas configuradas"
                description="Crea series para asignar códigos automáticos a documentos y expedientes."
                action={
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleOpenCreate}
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Crear primera serie
                  </Button>
                }
              />
            )
          }
        />
      </CompactCatalogCard>

      <Dialog
        open={dialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSubmitting) setDialogOpen(false);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Editar serie: ${editing.nombre}` : "Nueva serie correlativa"}
            </DialogTitle>
            <DialogDescription>
              Configura la plantilla de numeración atómica y su ámbito.
            </DialogDescription>
          </DialogHeader>

          {dialogOpen && (
            <CorrelativoSerieFormBody
              key={editing?.id ?? "new-correlativo"}
              serie={editing}
              tipos={tipos}
              areas={areas}
              isSubmitting={isSubmitting}
              errorMessage={formError}
              onClose={() => setDialogOpen(false)}
              onSubmit={handleSubmit}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(adjusting)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !adjustMutation.isPending) setAdjusting(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajustar contador</DialogTitle>
            <DialogDescription>
              {adjusting
                ? `Define el último número emitido para "${adjusting.nombre}".`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {adjusting && (
            <AjustarContadorFormBody
              key={`adj-${adjusting.id}-${adjusting.ultimoNumero}`}
              serie={adjusting}
              isSubmitting={adjustMutation.isPending}
              errorMessage={adjustError}
              onClose={() => setAdjusting(null)}
              onSubmit={handleAdjust}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        title="Eliminar serie correlativa"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}"? Los códigos ya emitidos no se verán afectados.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
