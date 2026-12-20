import { zodResolver } from "@hookform/resolvers/zod";
import {
  Hash,
  Loader2,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  FormField,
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
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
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
} from "../types/catalogos.types";

const ANY_VALUE = "__ANY__";
const CURRENT_YEAR = new Date().getFullYear();

const FORMAT_TOKENS = [
  "{PREFIJO}",
  "{SIGLA}",
  "{ANIO}",
  "{MES}",
  "{SEQ:4}",
] as const;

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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Nombre de la serie"
          htmlFor="corr-nombre"
          required
          error={form.formState.errors.nombre?.message}
        >
          <Input
            id="corr-nombre"
            placeholder="Ej. Resoluciones Gerencia Legal"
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
                <SelectTrigger className="w-full">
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
                  <SelectTrigger className="w-full">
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

        <FormField label="Área / Gerencia (opcional)">
          <Controller
            control={form.control}
            name="areaId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger className="w-full">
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

        <FormField
          label="Prefijo"
          htmlFor="corr-prefijo"
          required
          error={form.formState.errors.prefijo?.message}
        >
          <Input
            id="corr-prefijo"
            placeholder="RES"
            className="font-mono uppercase"
            disabled={isSubmitting}
            {...form.register("prefijo")}
          />
        </FormField>

        <FormField
          label="Reinicio de secuencia"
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
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANUAL">Anual (por gestión)</SelectItem>
                  <SelectItem value="CONTINUO">
                    Continuo (sin reinicio)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label="Plantilla de formato"
            htmlFor="corr-formato"
            required
            error={form.formState.errors.formato?.message}
          >
            <div className="space-y-2">
              <Input
                id="corr-formato"
                placeholder="{PREFIJO}-{ANIO}-{SEQ:4}"
                className="font-mono text-xs"
                disabled={isSubmitting}
                {...form.register("formato")}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] text-muted-foreground">
                    Variables:
                  </span>
                  {FORMAT_TOKENS.map((token) => (
                    <Button
                      key={token}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 font-mono text-[10px]"
                      onClick={() => appendToken(token)}
                      disabled={isSubmitting}
                    >
                      {token}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-muted-foreground">Vista previa:</span>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {livePreview || "—"}
                  </Badge>
                </div>
              </div>
            </div>
          </FormField>
        </div>

        <FormField
          label="Número inicial del período"
          htmlFor="corr-inicial"
          error={form.formState.errors.numeroInicial?.message}
        >
          <Input
            id="corr-inicial"
            type="number"
            min={1}
            max={9999999}
            disabled={isSubmitting}
            {...form.register("numeroInicial")}
          />
        </FormField>

        <div className="grid gap-2 sm:grid-cols-3 sm:col-span-2">
          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Asignar automáticamente</span>
            <Controller
              control={form.control}
              name="autoAsignar"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Permitir código manual</span>
            <Controller
              control={form.control}
              name="permitirManual"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Serie activa</span>
            <Controller
              control={form.control}
              name="activo"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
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
  const nextSeq = Number(watchedUltimo || 0) + 1;
  const preview = renderLocalPreview(
    serie.formato,
    serie.prefijo,
    serie.area?.sigla ?? "",
    nextSeq,
  );

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="grid gap-4 sm:grid-cols-2">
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
              disabled={isSubmitting}
              {...form.register("periodo")}
            />
          </FormField>
        )}
      </div>

      <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-xs">
        <span className="text-muted-foreground">
          El próximo documento recibirá:
        </span>
        <Badge variant="secondary" className="font-mono">
          {preview}
        </Badge>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Aplicar ajuste
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CorrelativosTab() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CatCorrelativoSerie | null>(null);
  const [adjusting, setAdjusting] = useState<CatCorrelativoSerie | null>(null);
  const [deleting, setDeleting] = useState<CatCorrelativoSerie | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const seriesQuery = useCorrelativosSeriesQuery();
  const tiposQuery = useTiposDocumentalesQuery(false);
  const areasQuery = useAreasQuery(false);

  const createMutation = useCreateCorrelativoSerieMutation();
  const updateMutation = useUpdateCorrelativoSerieMutation();
  const adjustMutation = useAjustarContadorCorrelativoMutation();
  const deleteMutation = useDeleteCorrelativoSerieMutation();

  const series = seriesQuery.data ?? [];
  const tipos = tiposQuery.data ?? [];
  const areas = areasQuery.data ?? [];

  const handleOpenCreate = () => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (serie: CatCorrelativoSerie) => {
    setEditing(serie);
    setFormError(null);
    setDialogOpen(true);
  };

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
          onSuccess: () => setDialogOpen(false),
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
          onSuccess: () => setDialogOpen(false),
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    }
  };

  const handleAdjust = (values: AjustarContadorFormValues) => {
    if (!adjusting) return;
    setAdjustError(null);
    adjustMutation.mutate(
      {
        id: adjusting.id,
        payload: {
          ultimoNumero: Number(values.ultimoNumero),
          periodo: values.periodo ? Number(values.periodo) : undefined,
        },
      },
      {
        onSuccess: () => setAdjusting(null),
        onError: (err) => setAdjustError(getApiErrorMessage(err)),
      },
    );
  };

  const handleDelete = () => {
    if (!deleting) return;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => setDeleting(null),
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
            <div>
              <div className="font-medium">{serie.nombre}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge variant="outline" className="text-[10px]">
                  {CORRELATIVO_ENTIDAD_LABELS[serie.entidad]}
                </Badge>
                {serie.tipoDocumental && (
                  <Badge variant="secondary" className="text-[10px]">
                    {serie.tipoDocumental.nombre}
                  </Badge>
                )}
                {serie.area && (
                  <Badge variant="secondary" className="text-[10px]">
                    {serie.area.nombre}
                  </Badge>
                )}
                {!serie.tipoDocumental && !serie.area && (
                  <span className="text-[11px] text-muted-foreground">
                    Ámbito general
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "formato",
        meta: {
          label: "Formato",
          cellClassName: "font-mono text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Formato" />
        ),
        cell: ({ row }) => row.original.formato,
      },
      {
        accessorKey: "reinicio",
        meta: {
          label: "Reinicio",
          cellClassName: "text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Reinicio" />
        ),
        cell: ({ row }) => {
          const serie = row.original;
          return (
            <div>
              <div>{CORRELATIVO_REINICIO_LABELS[serie.reinicio]}</div>
              {serie.reinicio === "ANUAL" && (
                <div className="text-[11px] text-muted-foreground">
                  Gestión {serie.periodoActual}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "ultimoNumero",
        meta: { label: "Último / Próximo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Último / Próximo" />
        ),
        cell: ({ row }) => {
          const serie = row.original;
          return (
            <div>
              <div className="text-[11px] text-muted-foreground">
                Emitidos: <span className="font-mono">{serie.ultimoNumero}</span>
              </div>
              <Badge variant="secondary" className="mt-0.5 font-mono text-xs">
                {serie.proximoCodigo}
              </Badge>
            </div>
          );
        },
      },
      {
        id: "reglas",
        accessorFn: (serie) =>
          `${serie.autoAsignar ? "Auto" : ""} ${serie.permitirManual ? "Permite manual" : "Solo auto"}`,
        meta: { label: "Reglas" },
        header: "Reglas",
        cell: ({ row }) => {
          const serie = row.original;
          return (
            <div className="flex flex-wrap gap-1">
              {serie.autoAsignar && (
                <Badge variant="outline" className="text-[10px]">
                  Auto
                </Badge>
              )}
              <Badge
                variant={serie.permitirManual ? "outline" : "destructive"}
                className="text-[10px]"
              >
                {serie.permitirManual ? "Permite manual" : "Solo auto"}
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
          <Badge variant={row.original.activo ? "default" : "secondary"}>
            {row.original.activo ? "Activa" : "Inactiva"}
          </Badge>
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
          return (
            <div className="flex justify-end gap-1">
              <ActionIconButton
                label="Ajustar contador"
                icon={<RotateCw className="size-4" />}
                onClick={() => {
                  setAdjustError(null);
                  setAdjusting(serie);
                }}
              />
              <ActionIconButton
                label="Editar serie"
                icon={<Pencil className="size-4" />}
                onClick={() => handleOpenEdit(serie)}
              />
              <ActionIconButton
                label="Eliminar serie"
                icon={<Trash2 className="size-4" />}
                destructive
                onClick={() => setDeleting(serie)}
              />
            </div>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      {seriesQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(seriesQuery.error)} />
      )}
      {deleteMutation.isError && (
        <ErrorAlert message={getApiErrorMessage(deleteMutation.error)} />
      )}

      <DataTableCard
        title={`Series correlativas (${series.length})`}
        description="Numeración atómica por Tipo Documental, Área/Gerencia o Expediente. Los contadores son seguros ante concurrencia y nunca reutilizan números eliminados."
        filters={
          <Button size="sm" onClick={handleOpenCreate}>
            <Plus className="mr-1.5 size-4" />
            Nueva serie
          </Button>
        }
        isLoading={seriesQuery.isLoading}
      >
        <DataTable
          columns={columns}
          data={series}
          getRowId={(serie) => serie.id}
          searchable
          searchPlaceholder="Buscar por serie, formato o ámbito..."
          emptyState={
            <EmptyState
              icon={<Hash className="size-10" />}
              title="Sin series correlativas configuradas"
              description="Crea series para asignar códigos automáticos a documentos y expedientes."
              action={
                <Button size="sm" onClick={handleOpenCreate}>
                  <Plus className="mr-1.5 size-4" />
                  Crear primera serie
                </Button>
              }
            />
          }
        />
      </DataTableCard>

      <Dialog
        open={dialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSubmitting) setDialogOpen(false);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Editar serie: ${editing.nombre}`
                : "Nueva serie correlativa"}
            </DialogTitle>
            <DialogDescription>
              Configura la plantilla de numeración y el ámbito de aplicación
              para asignar correlativos atómicos automáticamente.
            </DialogDescription>
          </DialogHeader>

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
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(adjusting)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !adjustMutation.isPending) setAdjusting(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Ajustar contador correlativo</DialogTitle>
            <DialogDescription>
              {adjusting
                ? `Define el último número emitido para "${adjusting.nombre}". Útil al iniciar a mitad de gestión.`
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
            ? `¿Seguro que deseas eliminar la serie "${deleting.nombre}"? Los códigos ya emitidos en documentos y expedientes no se verán afectados.`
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
