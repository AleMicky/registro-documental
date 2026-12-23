import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Calendar,
  ClipboardList,
  Download,
  Eye,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  PageContainer,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMiAccesoQuery } from "@/modules/seguridad/hooks/useAcceso";
import { AuditoriaDetailSheet } from "../components/AuditoriaDetailSheet";
import {
  AUDITORIA_RECURSO_TIPOS,
  type AuditoriaFilterFormValues,
  auditoriaFilterSchema,
} from "../schemas/auditoria.schema";
import {
  type AuditoriaLogItem,
  exportAuditoriaCsv,
  listAuditoria,
  type ListAuditoriaParams,
} from "../services/auditoria.service";
import {
  type DatePreset,
  detectDatePreset,
  extractDetailPreview,
  formatAccionLabel,
  formatCompactDateTime,
  formatRecursoTipoLabel,
  getAccionesForRecurso,
  getAccionVisual,
  getDatePresetRange,
  toFilterParams,
} from "../utils/auditoria.display";

const ALL_VALUE = "ALL";
const PAGE_SIZE_OPTIONS = [20, 50, 100];

const DEFAULT_FORM_VALUES: AuditoriaFilterFormValues = {
  usuario: "",
  recursoTipo: ALL_VALUE,
  accion: ALL_VALUE,
  desde: "",
  hasta: "",
};

const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7d" },
  { id: "30d", label: "30d" },
];

type AppliedFilters = Omit<ListAuditoriaParams, "page" | "limit">;

export function AuditoriaPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [filters, setFilters] = useState<AppliedFilters>({});
  const [selectedLog, setSelectedLog] = useState<AuditoriaLogItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;

  const form = useForm<AuditoriaFilterFormValues>({
    resolver: zodResolver(auditoriaFilterSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const watchedValues = useWatch({ control: form.control });
  const currentRecursoTipo = watchedValues.recursoTipo ?? ALL_VALUE;
  const currentDesde = watchedValues.desde ?? "";
  const currentHasta = watchedValues.hasta ?? "";
  const currentUsuario = watchedValues.usuario ?? "";

  const availableAcciones = useMemo(
    () => getAccionesForRecurso(currentRecursoTipo),
    [currentRecursoTipo],
  );

  const activeDatePreset = useMemo(
    () => detectDatePreset(currentDesde, currentHasta),
    [currentDesde, currentHasta],
  );

  const queryParams: ListAuditoriaParams = {
    page,
    limit,
    ...filters,
  };

  const auditoriaQuery = useQuery({
    queryKey: ["auditoria", queryParams],
    queryFn: () => listAuditoria(queryParams),
    enabled: canManageSecurity,
    placeholderData: keepPreviousData,
  });

  const applyFormValues = useCallback((values: AuditoriaFilterFormValues) => {
    setPage(1);
    setExportError(null);
    setFilters(toFilterParams(values, ALL_VALUE));
  }, []);

  const handleFilterSubmit = (values: AuditoriaFilterFormValues) => {
    applyFormValues(values);
  };

  const handleRecursoChange = (nextRecurso: string) => {
    form.setValue("recursoTipo", nextRecurso);
    const nextAcciones = getAccionesForRecurso(nextRecurso);
    const currentAccion = form.getValues("accion");
    if (
      currentAccion !== ALL_VALUE &&
      !nextAcciones.includes(currentAccion)
    ) {
      form.setValue("accion", ALL_VALUE);
    }
    const nextValues = form.getValues();
    if (!nextValues.desde || !nextValues.hasta || nextValues.hasta >= nextValues.desde) {
      form.clearErrors("hasta");
      applyFormValues(nextValues);
    }
  };

  const handleAccionChange = (nextAccion: string) => {
    form.setValue("accion", nextAccion);
    const nextValues = form.getValues();
    if (!nextValues.desde || !nextValues.hasta || nextValues.hasta >= nextValues.desde) {
      form.clearErrors("hasta");
      applyFormValues(nextValues);
    }
  };

  const handleDatePreset = (preset: DatePreset) => {
    if (activeDatePreset === preset) {
      form.setValue("desde", "");
      form.setValue("hasta", "");
    } else {
      const range = getDatePresetRange(preset);
      form.setValue("desde", range.desde);
      form.setValue("hasta", range.hasta);
    }
    form.clearErrors("hasta");
    applyFormValues(form.getValues());
  };

  const handleReset = useCallback(() => {
    form.reset(DEFAULT_FORM_VALUES);
    setPage(1);
    setFilters({});
    setExportError(null);
  }, [form]);

  const removeSingleFilter = useCallback(
    (key: keyof AppliedFilters) => {
      if (key === "usuario") {
        form.setValue("usuario", "");
      } else if (key === "recursoTipo") {
        form.setValue("recursoTipo", ALL_VALUE);
      } else if (key === "accion") {
        form.setValue("accion", ALL_VALUE);
      } else if (key === "desde") {
        form.setValue("desde", "");
        form.clearErrors("hasta");
      } else if (key === "hasta") {
        form.setValue("hasta", "");
        form.clearErrors("hasta");
      }
      setPage(1);
      setFilters((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [form],
  );

  const handleQuickFilterByUser = useCallback(
    (usuario: string) => {
      form.setValue("usuario", usuario);
      applyFormValues(form.getValues());
    },
    [applyFormValues, form],
  );

  const handleQuickFilterByRecursoTipo = useCallback(
    (recursoTipo: string) => {
      form.setValue("recursoTipo", recursoTipo);
      const nextAcciones = getAccionesForRecurso(recursoTipo);
      if (
        form.getValues("accion") !== ALL_VALUE &&
        !nextAcciones.includes(form.getValues("accion"))
      ) {
        form.setValue("accion", ALL_VALUE);
      }
      applyFormValues(form.getValues());
    },
    [applyFormValues, form],
  );

  const handlePageSizeChange = (nextLimit: number) => {
    setLimit(nextLimit);
    setPage(1);
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      await exportAuditoriaCsv(filters);
    } catch (error) {
      setExportError(getApiErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  };

  const items = auditoriaQuery.data?.data ?? [];
  const meta = auditoriaQuery.data?.meta;

  const activeFilterChips = useMemo(() => {
    const chips: { key: keyof AppliedFilters; label: string; value: string }[] =
      [];
    if (filters.usuario) {
      chips.push({ key: "usuario", label: "Usuario", value: filters.usuario });
    }
    if (filters.recursoTipo) {
      chips.push({
        key: "recursoTipo",
        label: "Recurso",
        value: formatRecursoTipoLabel(filters.recursoTipo),
      });
    }
    if (filters.accion) {
      chips.push({
        key: "accion",
        label: "Acción",
        value: formatAccionLabel(filters.accion),
      });
    }
    if (filters.desde) {
      chips.push({
        key: "desde",
        label: "Desde",
        value: filters.desde.slice(0, 10),
      });
    }
    if (filters.hasta) {
      chips.push({
        key: "hasta",
        label: "Hasta",
        value: filters.hasta.slice(0, 10),
      });
    }
    return chips;
  }, [filters]);

  const hasAnyFilterOrInput =
    activeFilterChips.length > 0 ||
    Boolean(currentUsuario.trim()) ||
    currentRecursoTipo !== ALL_VALUE ||
    (watchedValues.accion ?? ALL_VALUE) !== ALL_VALUE ||
    Boolean(currentDesde) ||
    Boolean(currentHasta);

  const columns = useMemo<DataTableColumnDef<AuditoriaLogItem>[]>(
    () => [
      {
        accessorKey: "createdAt",
        meta: {
          label: "Fecha y hora",
          className: "w-[136px]",
          cellClassName:
            "font-mono text-[11px] text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Fecha" />
        ),
        cell: ({ row }) => (
          <span title={formatDateTime(row.original.createdAt)}>
            {formatCompactDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: "usuario",
        meta: {
          label: "Usuario",
          className: "w-[140px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => (
          <div className="flex max-w-[140px] items-center gap-1.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <User className="size-3" />
            </span>
            <span
              className="truncate text-xs font-medium text-foreground"
              title={row.original.usuario}
            >
              {row.original.usuario}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "accion",
        meta: {
          label: "Acción",
          className: "w-[200px]",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Acción" />
        ),
        cell: ({ row }) => {
          const { accion } = row.original;
          const visual = getAccionVisual(accion);
          return (
            <Badge
              variant="outline"
              title={accion}
              className={cn(
                "h-5 gap-1.5 px-2 text-[11px] font-medium",
                visual.badgeClassName,
              )}
            >
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  visual.dotClassName,
                )}
              />
              {formatAccionLabel(accion)}
            </Badge>
          );
        },
      },
      {
        id: "recurso",
        accessorFn: (log) =>
          `${log.recursoTipo} ${log.recursoNombre ?? log.recursoId ?? ""}`,
        meta: {
          label: "Recurso",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Recurso" />
        ),
        cell: ({ row }) => {
          const log = row.original;
          const resourceLabel = log.recursoNombre ?? log.recursoId ?? "—";
          return (
            <div className="flex max-w-[260px] items-center gap-1.5">
              <Badge
                variant="outline"
                className="h-5 shrink-0 rounded px-1.5 text-[10px] font-medium text-muted-foreground"
              >
                {formatRecursoTipoLabel(log.recursoTipo)}
              </Badge>
              <span
                className="truncate text-xs font-medium text-foreground"
                title={resourceLabel}
              >
                {resourceLabel}
              </span>
            </div>
          );
        },
      },
      {
        id: "detalle",
        accessorFn: (log) => (log.detalle ? JSON.stringify(log.detalle) : ""),
        enableSorting: false,
        meta: {
          label: "Detalle",
        },
        header: "Detalle",
        cell: ({ row }) => {
          const { entries, remaining } = extractDetailPreview(
            row.original.detalle,
            2,
          );
          if (entries.length === 0) {
            return <span className="text-xs text-muted-foreground/60">—</span>;
          }
          return (
            <div className="flex max-w-[300px] items-center gap-1 overflow-hidden">
              {entries.map((entry) => (
                <span
                  key={entry.key}
                  title={`${entry.key}: ${entry.value}`}
                  className="inline-flex max-w-[140px] items-center gap-1 truncate rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px]"
                >
                  <span className="shrink-0 text-muted-foreground">
                    {entry.key}:
                  </span>
                  <span className="truncate text-foreground">
                    {entry.value}
                  </span>
                </span>
              ))}
              {remaining > 0 && (
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  +{remaining}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "ip",
        meta: {
          label: "IP",
          className: "w-[115px]",
          cellClassName: "font-mono text-[11px] text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="IP" />
        ),
        cell: ({ row }) => row.original.ip ?? "—",
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          className: "w-9 text-right",
        },
        header: () => <span className="sr-only">Ver</span>,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:text-foreground"
            title="Ver detalle del evento"
            aria-label="Ver detalle del evento"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedLog(row.original);
            }}
          >
            <Eye className="size-3.5" />
          </Button>
        ),
      },
    ],
    [],
  );

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Encabezado compacto */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Auditoría Institucional
            </h1>
            {meta && (
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
              >
                {meta.total.toLocaleString("es-BO")} evento(s)
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Trazabilidad de documentos, expedientes, seguridad, catálogos,
            sitios y permisos ACL.
          </p>
        </div>

        {canManageSecurity && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={() => void auditoriaQuery.refetch()}
              disabled={auditoriaQuery.isFetching}
              title="Actualizar bitácora"
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  auditoriaQuery.isFetching && "animate-spin",
                )}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={() => void handleExportCsv()}
              disabled={isExporting}
              title={
                activeFilterChips.length > 0
                  ? "Exportar eventos con los filtros activos"
                  : "Exportar bitácora a CSV"
              }
            >
              {isExporting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              Exportar CSV
              {activeFilterChips.length > 0 && (
                <span className="rounded bg-primary/15 px-1 font-mono text-[10px] text-primary">
                  {activeFilterChips.length}
                </span>
              )}
            </Button>
          </div>
        )}
      </div>

      {exportError && <ErrorAlert message={exportError} />}

      {miAccesoQuery.isLoading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Verificando permisos de auditoría...
        </div>
      ) : miAccesoQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(miAccesoQuery.error)} />
      ) : !canManageSecurity ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-5">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Acceso restringido</p>
              <p className="text-xs text-muted-foreground">
                Solo cuentas administradoras pueden consultar la bitácora de
                auditoría institucional.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden border-border/80 py-0">
          {/* Barra de filtros compacta */}
          <div className="border-b border-border/70 bg-muted/20 px-3 py-2.5">
            <form
              onSubmit={form.handleSubmit(handleFilterSubmit)}
              className="space-y-2"
              noValidate
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {/* Usuario */}
                <div className="relative min-w-[160px] flex-1 sm:max-w-[200px]">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Usuario..."
                    aria-label="Filtrar por usuario"
                    className="h-8 bg-background pl-8 pr-7 text-xs md:text-xs"
                    {...form.register("usuario")}
                  />
                  {currentUsuario && (
                    <button
                      type="button"
                      onClick={() => removeSingleFilter("usuario")}
                      aria-label="Limpiar usuario"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>

                {/* Recurso */}
                <Controller
                  control={form.control}
                  name="recursoTipo"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={handleRecursoChange}
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label="Filtrar por recurso"
                        className="h-8 w-full bg-background text-xs sm:w-[155px]"
                      >
                        <SelectValue placeholder="Recurso" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL_VALUE} className="text-xs">
                          Todos los recursos
                        </SelectItem>
                        {AUDITORIA_RECURSO_TIPOS.map((tipo) => (
                          <SelectItem
                            key={tipo}
                            value={tipo}
                            className="text-xs"
                          >
                            {formatRecursoTipoLabel(tipo)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />

                {/* Acción */}
                <Controller
                  control={form.control}
                  name="accion"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={handleAccionChange}
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label="Filtrar por acción"
                        className="h-8 w-full bg-background text-xs sm:w-[205px]"
                      >
                        <SelectValue placeholder="Acción" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        <SelectItem value={ALL_VALUE} className="text-xs">
                          Todas las acciones
                        </SelectItem>
                        {availableAcciones.map((acc) => {
                          const visual = getAccionVisual(acc);
                          return (
                            <SelectItem
                              key={acc}
                              value={acc}
                              className="text-xs"
                            >
                              <span className="flex items-center gap-1.5">
                                <span
                                  className={cn(
                                    "size-1.5 shrink-0 rounded-full",
                                    visual.dotClassName,
                                  )}
                                />
                                {formatAccionLabel(acc)}
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  )}
                />

                {/* Rango de fechas inline */}
                <div className="flex h-8 items-center gap-1 rounded-md border border-input bg-background px-2 shadow-xs">
                  <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
                  <input
                    id="aud-desde"
                    type="date"
                    aria-label="Fecha desde"
                    title="Fecha desde"
                    className="w-[108px] bg-transparent text-xs text-foreground outline-none dark:[color-scheme:dark]"
                    {...form.register("desde")}
                  />
                  <span className="text-xs text-muted-foreground">–</span>
                  <input
                    id="aud-hasta"
                    type="date"
                    aria-label="Fecha hasta"
                    title="Fecha hasta"
                    className="w-[108px] bg-transparent text-xs text-foreground outline-none dark:[color-scheme:dark]"
                    {...form.register("hasta")}
                  />
                </div>

                {/* Presets rápidos de fecha */}
                <div className="inline-flex h-8 items-center rounded-md border border-input bg-background p-0.5">
                  {DATE_PRESETS.map((preset) => {
                    const isActive = activeDatePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleDatePreset(preset.id)}
                        className={cn(
                          "h-full rounded-sm px-2 text-[11px] font-medium transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Botones de acción */}
                <div className="ml-auto flex items-center gap-1.5">
                  <Button
                    type="submit"
                    size="sm"
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Search className="size-3.5" />
                    Filtrar
                  </Button>

                  {hasAnyFilterOrInput && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={handleReset}
                      title="Limpiar filtros"
                    >
                      <RotateCcw className="size-3.5" />
                      <span className="hidden md:inline">Limpiar</span>
                    </Button>
                  )}
                </div>
              </div>

              {form.formState.errors.hasta?.message && (
                <p className="text-[11px] text-destructive">
                  {form.formState.errors.hasta.message}
                </p>
              )}
            </form>
          </div>

          {/* Chips de filtros activos */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/10 px-3 py-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Filtros:
              </span>
              {activeFilterChips.map((chip) => (
                <Badge
                  key={chip.key}
                  variant="secondary"
                  className="h-5 gap-1 pr-1 pl-2 text-[11px] font-normal"
                >
                  <span className="text-muted-foreground">{chip.label}:</span>
                  <span className="font-medium text-foreground">
                    {chip.value}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSingleFilter(chip.key)}
                    aria-label={`Quitar filtro ${chip.label}`}
                    className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-background/80 hover:text-foreground"
                  >
                    <X className="size-2.5" />
                  </button>
                </Badge>
              ))}
              <button
                type="button"
                onClick={handleReset}
                className="ml-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Limpiar todo
              </button>
            </div>
          )}

          {/* Tabla compacta */}
          <CardContent className="p-3">
            <DataTable
              columns={columns}
              data={items}
              getRowId={(log) => log.id}
              isLoading={auditoriaQuery.isLoading}
              skeletonRows={8}
              errorMessage={
                auditoriaQuery.isError
                  ? getApiErrorMessage(auditoriaQuery.error)
                  : null
              }
              initialColumnVisibility={{ ip: false }}
              tableClassName="[&_th]:h-8 [&_th]:px-2.5 [&_td]:px-2.5 [&_td]:py-1.5"
              onRowClick={(log) => setSelectedLog(log)}
              getRowClassName={(log) =>
                selectedLog?.id === log.id ? "bg-primary/5" : undefined
              }
              toolbarLeft={
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {auditoriaQuery.isFetching && !auditoriaQuery.isLoading ? (
                    <span className="inline-flex items-center gap-1.5 text-primary">
                      <Loader2 className="size-3 animate-spin" />
                      Actualizando registros...
                    </span>
                  ) : (
                    <span>
                      Haz clic en una fila para inspeccionar el evento completo.
                    </span>
                  )}
                </div>
              }
              serverPagination={
                meta
                  ? {
                      meta,
                      onPageChange: setPage,
                      onPageSizeChange: handlePageSizeChange,
                      pageSizeOptions: PAGE_SIZE_OPTIONS,
                    }
                  : undefined
              }
              emptyState={
                <EmptyState
                  icon={<ClipboardList className="size-9" />}
                  title={
                    activeFilterChips.length > 0
                      ? "Sin eventos para los filtros aplicados"
                      : "Sin eventos registrados"
                  }
                  description={
                    activeFilterChips.length > 0
                      ? "Intenta ampliar el rango de fechas o limpiar alguno de los criterios activos."
                      : "Las operaciones sobre documentos, expedientes, seguridad y permisos ACL aparecerán registradas aquí."
                  }
                  action={
                    activeFilterChips.length > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={handleReset}
                      >
                        <RotateCcw className="mr-1.5 size-3.5" />
                        Limpiar filtros
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
          </CardContent>
        </Card>
      )}

      <AuditoriaDetailSheet
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
        onFilterByUser={handleQuickFilterByUser}
        onFilterByRecursoTipo={handleQuickFilterByRecursoTipo}
      />
    </PageContainer>
  );
}
