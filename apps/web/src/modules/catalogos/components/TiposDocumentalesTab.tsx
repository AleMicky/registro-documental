import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Archive,
  ChevronDown,
  ChevronUp,
  Clock,
  FileType,
  Loader2,
  Pencil,
  Plus,
  Power,
  ShieldCheck,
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
import { Card, CardContent } from "@/components/ui/card";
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
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useCreateTipoDocumentalMutation,
  useDeleteTipoDocumentalMutation,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
  useUpdateTipoDocumentalMutation,
} from "../hooks/useCatalogos";
import {
  type TipoDocumentalFormValues,
  tipoDocumentalFormSchema,
} from "../schemas/catalogos.schema";
import {
  type CatTipoDocumental,
  DISPOSICION_FINAL_LABELS,
  type DisposicionFinal,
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

type RetentionFilter = "ALL" | "WITH_RETENTION" | "NO_RETENTION";

const CURRENT_YEAR = new Date().getFullYear();

function DisposicionBadge({
  disposicion,
}: {
  disposicion: DisposicionFinal | null;
}) {
  if (!disposicion) {
    return <span className="text-muted-foreground/50">—</span>;
  }

  if (disposicion === "CONSERVAR") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
      >
        <ShieldCheck className="size-3 shrink-0" />
        Conservar
      </Badge>
    );
  }

  if (disposicion === "ARCHIVAR") {
    return (
      <Badge
        variant="outline"
        className="h-5 gap-1 border-sky-500/30 bg-sky-500/10 px-1.5 text-[10px] font-medium text-sky-700 dark:text-sky-400"
      >
        <Archive className="size-3 shrink-0" />
        Archivar
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="h-5 gap-1 border-destructive/30 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
    >
      <Trash2 className="size-3 shrink-0" />
      Eliminar
    </Badge>
  );
}

function TipoFormBody({
  tipo,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  tipo: CatTipoDocumental | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: TipoDocumentalFormValues) => void;
}) {
  const isEditing = Boolean(tipo);
  const form = useForm<TipoDocumentalFormValues>({
    resolver: zodResolver(tipoDocumentalFormSchema),
    defaultValues: {
      codigo: tipo?.codigo ?? "",
      nombre: tipo?.nombre ?? "",
      prefijoCodigo: tipo?.prefijoCodigo ?? "",
      descripcion: tipo?.descripcion ?? "",
      plazoRetencionAnios:
        tipo?.plazoRetencionAnios !== null &&
        tipo?.plazoRetencionAnios !== undefined
          ? String(tipo.plazoRetencionAnios)
          : "",
      disposicionFinal: tipo?.disposicionFinal ?? "NONE",
      activo: tipo?.activo ?? true,
    },
  });

  const watchedPrefijo = useWatch({
    control: form.control,
    name: "prefijoCodigo",
  });
  const watchedPlazo = useWatch({
    control: form.control,
    name: "plazoRetencionAnios",
  });
  const watchedDisposicion = useWatch({
    control: form.control,
    name: "disposicionFinal",
  });

  const sampleCode = watchedPrefijo?.trim()
    ? `${watchedPrefijo.trim().toUpperCase()}-${CURRENT_YEAR}-0001`
    : null;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title="Identificación y prefijo">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Código"
            htmlFor="tipo-codigo"
            required
            error={form.formState.errors.codigo?.message}
          >
            <Input
              id="tipo-codigo"
              placeholder="CONTRATO"
              className="h-9 font-mono text-xs uppercase"
              disabled={isEditing || isSubmitting}
              {...form.register("codigo")}
            />
          </FormField>

          <FormField
            label="Prefijo correlativo"
            htmlFor="tipo-prefijo"
            hint={sampleCode ? `Ej. ${sampleCode}` : "Ej. CON"}
            error={form.formState.errors.prefijoCodigo?.message}
          >
            <Input
              id="tipo-prefijo"
              placeholder="CON"
              className="h-9 font-mono text-xs uppercase"
              disabled={isSubmitting}
              {...form.register("prefijoCodigo")}
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField
              label="Nombre del tipo documental"
              htmlFor="tipo-nombre"
              required
              error={form.formState.errors.nombre?.message}
            >
              <Input
                id="tipo-nombre"
                placeholder="Contrato"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("nombre")}
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Descripción"
              htmlFor="tipo-desc"
              error={form.formState.errors.descripcion?.message}
            >
              <Input
                id="tipo-desc"
                placeholder="Alcance de este tipo documental"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("descripcion")}
              />
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title="Política de retención">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Plazo (años)"
            htmlFor="tipo-retencion"
            hint="Vacío si no aplica vencimiento"
            error={form.formState.errors.plazoRetencionAnios?.message}
          >
            <Input
              id="tipo-retencion"
              type="number"
              min={1}
              max={100}
              placeholder="Ej. 10"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("plazoRetencionAnios")}
            />
          </FormField>

          <FormField
            label="Disposición final"
            error={form.formState.errors.disposicionFinal?.message}
          >
            <Controller
              control={form.control}
              name="disposicionFinal"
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
                    <SelectItem value="NONE">Sin definir</SelectItem>
                    <SelectItem value="CONSERVAR">
                      Conservar permanentemente
                    </SelectItem>
                    <SelectItem value="ARCHIVAR">
                      Transferir a archivo histórico
                    </SelectItem>
                    <SelectItem value="ELIMINAR">
                      Eliminar al vencimiento
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>

        {(watchedPlazo || watchedDisposicion !== "NONE") && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/35 px-2.5 py-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5 text-primary" />
              {watchedPlazo
                ? `Vigencia de ${watchedPlazo} año(s)`
                : "Sin plazo fijo"}
            </span>
            <DisposicionBadge
              disposicion={
                watchedDisposicion === "NONE" ? null : watchedDisposicion
              }
            />
          </div>
        )}

        <Controller
          control={form.control}
          name="activo"
          render={({ field }) => (
            <SwitchCard
              id="tipo-activo"
              title="Tipo documental activo"
              description="Visible en formularios y búsqueda."
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={isSubmitting}
            />
          )}
        />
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
          {isEditing ? "Guardar cambios" : "Crear tipo"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TiposDocumentalesTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [retentionFilter, setRetentionFilter] =
    useState<RetentionFilter>("ALL");
  const [alertsExpanded, setAlertsExpanded] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatTipoDocumental | null>(null);
  const [deleting, setDeleting] = useState<CatTipoDocumental | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const tiposQuery = useTiposDocumentalesQuery(false);
  const alertasQuery = useRetencionAlertasQuery();
  const createMutation = useCreateTipoDocumentalMutation();
  const updateMutation = useUpdateTipoDocumentalMutation();
  const deleteMutation = useDeleteTipoDocumentalMutation();

  const items = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const alertas = alertasQuery.data;

  const activeCount = useMemo(
    () => items.filter((t) => t.activo).length,
    [items],
  );
  const inactiveCount = items.length - activeCount;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((tipo) => {
      if (statusFilter === "ACTIVE" && !tipo.activo) return false;
      if (statusFilter === "INACTIVE" && tipo.activo) return false;
      if (
        retentionFilter === "WITH_RETENTION" &&
        tipo.plazoRetencionAnios === null
      ) {
        return false;
      }
      if (
        retentionFilter === "NO_RETENTION" &&
        tipo.plazoRetencionAnios !== null
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tipo.nombre.toLowerCase().includes(q) ||
        tipo.codigo.toLowerCase().includes(q) ||
        (tipo.prefijoCodigo ?? "").toLowerCase().includes(q) ||
        (tipo.descripcion ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, retentionFilter]);

  const handleOpenCreate = useCallback(() => {
    setFormError(null);
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleToggleActive = useCallback(
    (tipo: CatTipoDocumental) => {
      setTogglingId(tipo.id);
      const nextActive = !tipo.activo;
      updateMutation.mutate(
        { id: tipo.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Tipo activado" : "Tipo desactivado",
              tipo.nombre,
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

  type RetencionAlertaItem = NonNullable<typeof alertas>["items"][number];

  const alertaColumns = useMemo<DataTableColumnDef<RetencionAlertaItem>[]>(
    () => [
      {
        id: "documento",
        accessorFn: (alerta) => `${alerta.codigo ?? ""} ${alerta.titulo}`,
        meta: { label: "Documento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Documento" />
        ),
        cell: ({ row }) => {
          const alerta = row.original;
          return (
            <div className="min-w-0">
              <span className="font-medium text-foreground">{alerta.titulo}</span>
              {alerta.codigo && (
                <code className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                  {alerta.codigo}
                </code>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "tipoDocumental",
        meta: { label: "Tipo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) => (
          <span>
            {row.original.tipoDocumental} ({row.original.plazoRetencionAnios}a)
          </span>
        ),
      },
      {
        accessorKey: "fechaVencimiento",
        meta: { label: "Vencimiento" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Vencimiento" />
        ),
        cell: ({ row }) => {
          const alerta = row.original;
          const isVencido = alerta.estadoAlerta === "VENCIDO";
          const daysAbs = Math.abs(alerta.diasRestantes);
          return (
            <div className="flex items-center gap-1.5">
              <Badge
                variant="outline"
                className={cn(
                  "h-5 px-1.5 text-[10px] font-medium tabular-nums",
                  isVencido
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                )}
              >
                {formatDate(alerta.fechaVencimiento)}
              </Badge>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  isVencido ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {isVencido ? `-${daysAbs}d` : `${daysAbs}d`}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "disposicionFinal",
        meta: { label: "Disposición" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disposición" />
        ),
        cell: ({ row }) => (
          <DisposicionBadge disposicion={row.original.disposicionFinal} />
        ),
      },
    ],
    [],
  );

  const tipoColumns = useMemo<DataTableColumnDef<CatTipoDocumental>[]>(
    () => [
      {
        id: "nombre",
        accessorFn: (tipo) =>
          `${tipo.nombre} ${tipo.codigo} ${tipo.prefijoCodigo ?? ""} ${tipo.descripcion ?? ""}`,
        meta: {
          label: "Tipo documental",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo documental" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  tipo.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-sky-500/12 text-sky-600 dark:text-sky-400"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <FileType className="size-3" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-foreground">
                    {tipo.nombre}
                  </span>
                  <code className="rounded bg-muted/70 px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
                    {tipo.codigo}
                  </code>
                </div>
                {tipo.descripcion && (
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">
                    {tipo.descripcion}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "prefijoCodigo",
        meta: { label: "Prefijo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Prefijo" />
        ),
        cell: ({ row }) =>
          row.original.prefijoCodigo ? (
            <Badge
              variant="outline"
              className="h-5 font-mono text-[10px] font-medium"
            >
              {row.original.prefijoCodigo}
            </Badge>
          ) : (
            <span className="text-muted-foreground/50">—</span>
          ),
      },
      {
        accessorKey: "plazoRetencionAnios",
        meta: { label: "Retención" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Retención" />
        ),
        cell: ({ row }) =>
          row.original.plazoRetencionAnios ? (
            <span className="inline-flex items-center gap-1 font-medium tabular-nums">
              <Clock className="size-3 text-muted-foreground" />
              {row.original.plazoRetencionAnios} año(s)
            </span>
          ) : (
            <span className="text-muted-foreground/50">—</span>
          ),
      },
      {
        accessorKey: "disposicionFinal",
        meta: { label: "Disposición" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Disposición" />
        ),
        cell: ({ row }) => (
          <span
            title={
              row.original.disposicionFinal
                ? DISPOSICION_FINAL_LABELS[row.original.disposicionFinal]
                : undefined
            }
          >
            <DisposicionBadge disposicion={row.original.disposicionFinal} />
          </span>
        ),
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => <CatalogStatusBadge active={row.original.activo} />,
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          headerClassName: "w-24 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const tipo = row.original;
          const isToggling = togglingId === tipo.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label={tipo.activo ? "Desactivar tipo" : "Activar tipo"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(tipo)}
              />
              <ActionIconButton
                label="Editar tipo documental"
                icon={<Pencil className="size-3.5" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(tipo);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar tipo documental"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(tipo)}
              />
            </div>
          );
        },
      },
    ],
    [handleToggleActive, togglingId],
  );

  const hasAlerts =
    Boolean(alertas) &&
    ((alertas?.totalVencidos ?? 0) > 0 || (alertas?.totalProximos ?? 0) > 0);
  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "ALL" ||
    retentionFilter !== "ALL";

  return (
    <div className="space-y-3">
      {hasAlerts && alertas && (
        <Card
          className={cn(
            "gap-0 overflow-hidden py-0",
            alertas.totalVencidos > 0
              ? "border-destructive/35 bg-destructive/[0.02]"
              : "border-amber-500/40 bg-amber-500/[0.02]",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <div className="flex items-center gap-2 text-xs">
              <AlertTriangle
                className={cn(
                  "size-3.5 shrink-0",
                  alertas.totalVencidos > 0
                    ? "text-destructive"
                    : "text-amber-600 dark:text-amber-400",
                )}
              />
              <span className="font-medium text-foreground">
                Alertas de retención
              </span>
              {alertas.totalVencidos > 0 && (
                <Badge
                  variant="outline"
                  className="h-5 border-destructive/35 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive tabular-nums"
                >
                  {alertas.totalVencidos} vencido(s)
                </Badge>
              )}
              {alertas.totalProximos > 0 && (
                <Badge
                  variant="outline"
                  className="h-5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 tabular-nums dark:text-amber-400"
                >
                  {alertas.totalProximos} próximo(s) (&le; 90d)
                </Badge>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-[11px] text-muted-foreground"
              onClick={() => setAlertsExpanded((v) => !v)}
            >
              {alertsExpanded ? (
                <>
                  Ocultar
                  <ChevronUp className="size-3" />
                </>
              ) : (
                <>
                  Ver ({alertas.items.length})
                  <ChevronDown className="size-3" />
                </>
              )}
            </Button>
          </div>

          {alertsExpanded && (
            <CardContent className="border-t border-border/60 p-2.5">
              <DataTable
                columns={alertaColumns}
                data={alertas.items}
                getRowId={(alerta) => alerta.documentoId}
                showColumnToggle={false}
                tableClassName={COMPACT_TABLE_CLASS}
                initialPageSize={5}
                pageSizeOptions={[5, 10, 25]}
              />
            </CardContent>
          )}
        </Card>
      )}

      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar código, nombre o prefijo..."
                className={COMPACT_SEARCH_CLASS}
              />
              <Select
                value={retentionFilter}
                onValueChange={(v) => setRetentionFilter(v as RetentionFilter)}
              >
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Toda retención</SelectItem>
                  <SelectItem value="WITH_RETENTION">Con plazo</SelectItem>
                  <SelectItem value="NO_RETENTION">Sin plazo</SelectItem>
                </SelectContent>
              </Select>
              <StatusFilterPills
                value={statusFilter}
                onChange={setStatusFilter}
                totalCount={items.length}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
              />
            </div>
            <Button
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleOpenCreate}
            >
              <Plus className="size-3.5" />
              Nuevo tipo
            </Button>
          </>
        }
      >
        <DataTable
          columns={tipoColumns}
          data={filteredItems}
          getRowId={(tipo) => tipo.id}
          isLoading={tiposQuery.isLoading}
          errorMessage={
            tiposQuery.isError ? getApiErrorMessage(tiposQuery.error) : null
          }
          showColumnToggle={false}
          tableClassName={COMPACT_TABLE_CLASS}
          emptyState={
            hasFilters && items.length > 0 ? (
              <EmptyState
                icon={<FileType className="size-6" />}
                title="Sin tipos documentales coincidentes"
                description="Ajusta la búsqueda o los filtros activos."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                      setRetentionFilter("ALL");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<FileType className="size-6" />}
                title="No hay tipos documentales"
                description="Define tipos con prefijos de numeración y plazos de retención."
                action={
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleOpenCreate}
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Crear primer tipo
                  </Button>
                }
              />
            )
          }
        />
      </CompactCatalogCard>

      <Dialog
        open={formOpen}
        onOpenChange={(next) => {
          if (!next && !createMutation.isPending && !updateMutation.isPending) {
            setFormOpen(false);
          }
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Editar tipo: ${editing.nombre}` : "Nuevo tipo documental"}
            </DialogTitle>
            <DialogDescription>
              Configura prefijo correlativo y política de retención documental.
            </DialogDescription>
          </DialogHeader>

          {formOpen && (
            <TipoFormBody
              key={editing?.id ?? "new-tipo"}
              tipo={editing}
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              errorMessage={formError}
              onClose={() => setFormOpen(false)}
              onSubmit={(values) => {
                setFormError(null);
                const plazo = values.plazoRetencionAnios
                  ? Number(values.plazoRetencionAnios)
                  : null;
                const disposicion: DisposicionFinal | null =
                  values.disposicionFinal === "NONE"
                    ? null
                    : values.disposicionFinal;

                if (editing) {
                  updateMutation.mutate(
                    {
                      id: editing.id,
                      payload: {
                        nombre: values.nombre,
                        prefijoCodigo: values.prefijoCodigo
                          ? values.prefijoCodigo.toUpperCase()
                          : "",
                        descripcion: values.descripcion,
                        plazoRetencionAnios: plazo,
                        disposicionFinal: disposicion,
                        activo: values.activo,
                      },
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Tipo actualizado", values.nombre);
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                } else {
                  createMutation.mutate(
                    {
                      codigo: values.codigo.toUpperCase(),
                      nombre: values.nombre,
                      prefijoCodigo: values.prefijoCodigo
                        ? values.prefijoCodigo.toUpperCase()
                        : undefined,
                      descripcion: values.descripcion || undefined,
                      plazoRetencionAnios: plazo,
                      disposicionFinal: disposicion,
                      activo: values.activo,
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Tipo creado", values.nombre);
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                }
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar tipo documental"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}" del catálogo? Los documentos existentes mantendrán su registro.`
            : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const targetName = deleting.nombre;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Tipo eliminado", targetName);
              setDeleting(null);
            },
            onError: (err) => {
              toast.error("Error al eliminar tipo", getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
