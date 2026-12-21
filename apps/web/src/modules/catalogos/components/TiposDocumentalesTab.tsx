import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  FileType,
  Hash,
  Plus,
  Power,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useCorrelativosSeriesQuery } from "../hooks/useCorrelativos";
import { useMetadatosCamposQuery } from "../hooks/useMetadatos";
import {
  useCreateTipoDocumentalMutation,
  useDeleteTipoDocumentalMutation,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
  useUpdateTipoDocumentalMutation,
} from "../hooks/useTiposDocumentales";
import type { TipoDocumentalFormValues } from "../schemas/tipos-documentales.schema";
import type { CatCorrelativoSerie } from "../types/correlativos.types";
import type { CatMetadatoCampo } from "../types/metadatos.types";
import {
  type CatTipoDocumental,
  DISPOSICION_FINAL_LABELS,
  type DisposicionFinal,
} from "../types/tipos-documentales.types";
import {
  type ActiveStatusFilter,
  CatalogStatusBadge,
  COMPACT_SEARCH_CLASS,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  StatusFilterPills,
} from "./CatalogosUi";
import { GlobalConfigBar } from "./GlobalConfigBar";
import { GlobalCorrelativosSheet } from "./GlobalCorrelativosSheet";
import { GlobalMetadatosSheet } from "./GlobalMetadatosSheet";
import {
  TipoConfigSheet,
  type TipoConfigSubTab,
} from "./TipoConfigSheet";
import { DisposicionBadge, TipoDocumentalForm } from "./TipoDocumentalForm";

type RetentionFilter = "ALL" | "WITH_RETENTION" | "NO_RETENTION";

export type GlobalConfigPanel = "metadatos" | "correlativos" | null;

interface TiposDocumentalesTabProps {
  globalPanel?: GlobalConfigPanel;
  onGlobalPanelChange?: (panel: GlobalConfigPanel) => void;
}

export function TiposDocumentalesTab({
  globalPanel,
  onGlobalPanelChange,
}: TiposDocumentalesTabProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [retentionFilter, setRetentionFilter] =
    useState<RetentionFilter>("ALL");
  const [alertsExpanded, setAlertsExpanded] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CatTipoDocumental | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [selectedTipoId, setSelectedTipoId] = useState<string | null>(null);
  const [selectedSubTab, setSelectedSubTab] =
    useState<TipoConfigSubTab>("general");
  const [localGlobalPanel, setLocalGlobalPanel] =
    useState<GlobalConfigPanel>(null);

  const activeGlobalPanel =
    globalPanel !== undefined ? globalPanel : localGlobalPanel;
  const setActiveGlobalPanel = useCallback(
    (next: GlobalConfigPanel) => {
      if (onGlobalPanelChange) {
        onGlobalPanelChange(next);
      } else {
        setLocalGlobalPanel(next);
      }
    },
    [onGlobalPanelChange],
  );

  const tiposQuery = useTiposDocumentalesQuery(false);
  const alertasQuery = useRetencionAlertasQuery();
  const metadatosQuery = useMetadatosCamposQuery({});
  const correlativosQuery = useCorrelativosSeriesQuery();

  const createMutation = useCreateTipoDocumentalMutation();
  const updateMutation = useUpdateTipoDocumentalMutation();
  const deleteMutation = useDeleteTipoDocumentalMutation();

  const items = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const alertas = alertasQuery.data;
  const allMetadatos = useMemo(
    () => metadatosQuery.data ?? [],
    [metadatosQuery.data],
  );
  const allSeries = useMemo(
    () => correlativosQuery.data ?? [],
    [correlativosQuery.data],
  );

  const globalMetadatos = useMemo(
    () => allMetadatos.filter((m) => m.tipoDocumentalId === null),
    [allMetadatos],
  );
  const activeGlobalMetadatosCount = useMemo(
    () => globalMetadatos.filter((m) => m.activo).length,
    [globalMetadatos],
  );

  const metadatosByTipoId = useMemo(() => {
    const map = new Map<string, CatMetadatoCampo[]>();
    for (const campo of allMetadatos) {
      if (!campo.tipoDocumentalId) continue;
      const list = map.get(campo.tipoDocumentalId);
      if (list) {
        list.push(campo);
      } else {
        map.set(campo.tipoDocumentalId, [campo]);
      }
    }
    return map;
  }, [allMetadatos]);

  const expedienteSerie = useMemo(
    () =>
      allSeries.find(
        (s) => s.entidad === "EXPEDIENTE" && s.tipoDocumentalId === null,
      ) ?? null,
    [allSeries],
  );

  const documentoGenericSerie = useMemo(
    () =>
      allSeries.find(
        (s) => s.entidad === "DOCUMENTO" && s.tipoDocumentalId === null,
      ) ?? null,
    [allSeries],
  );

  const serieByTipoId = useMemo(() => {
    const map = new Map<string, CatCorrelativoSerie>();
    for (const serie of allSeries) {
      if (serie.entidad === "DOCUMENTO" && serie.tipoDocumentalId) {
        map.set(serie.tipoDocumentalId, serie);
      }
    }
    return map;
  }, [allSeries]);

  const selectedTipo = useMemo(
    () => items.find((t) => t.id === selectedTipoId) ?? null,
    [items, selectedTipoId],
  );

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
      const serie = serieByTipoId.get(tipo.id);
      return (
        tipo.nombre.toLowerCase().includes(q) ||
        tipo.codigo.toLowerCase().includes(q) ||
        (tipo.prefijoCodigo ?? "").toLowerCase().includes(q) ||
        (tipo.descripcion ?? "").toLowerCase().includes(q) ||
        (serie?.proximoCodigo ?? "").toLowerCase().includes(q) ||
        (serie?.formato ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, retentionFilter, serieByTipoId]);

  const handleOpenCreate = useCallback(() => {
    setCreateError(null);
    setCreateOpen(true);
  }, []);

  const handleOpenTipoConfig = useCallback(
    (tipo: CatTipoDocumental, subTab: TipoConfigSubTab = "general") => {
      setSelectedTipoId(tipo.id);
      setSelectedSubTab(subTab);
    },
    [],
  );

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

  const handleCreateSubmit = (values: TipoDocumentalFormValues) => {
    setCreateError(null);
    const plazo = values.plazoRetencionAnios
      ? Number(values.plazoRetencionAnios)
      : null;
    const disposicion: DisposicionFinal | null =
      values.disposicionFinal === "NONE" ? null : values.disposicionFinal;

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
        onSuccess: (created) => {
          setCreateOpen(false);
          toast.success("Tipo documental creado", created.nombre);
          setSelectedTipoId(created.id);
          setSelectedSubTab("metadatos");
        },
        onError: (err) => setCreateError(getApiErrorMessage(err)),
      },
    );
  };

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
              <span className="font-medium text-foreground">
                {alerta.titulo}
              </span>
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
            <button
              type="button"
              onClick={() => handleOpenTipoConfig(tipo, "general")}
              className="group flex w-full items-center gap-2 text-left"
            >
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
                  <span className="font-medium text-foreground group-hover:text-primary group-hover:underline">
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
            </button>
          );
        },
      },
      {
        id: "retencion",
        accessorFn: (tipo) => tipo.plazoRetencionAnios ?? -1,
        meta: { label: "Retención" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Retención" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          if (!tipo.plazoRetencionAnios && !tipo.disposicionFinal) {
            return <span className="text-muted-foreground/50">—</span>;
          }
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {tipo.plazoRetencionAnios && (
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Clock className="size-3 text-muted-foreground" />
                  {tipo.plazoRetencionAnios}a
                </span>
              )}
              {tipo.disposicionFinal && (
                <span title={DISPOSICION_FINAL_LABELS[tipo.disposicionFinal]}>
                  <DisposicionBadge disposicion={tipo.disposicionFinal} />
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "correlativo",
        accessorFn: (tipo) =>
          serieByTipoId.get(tipo.id)?.proximoCodigo ?? tipo.prefijoCodigo ?? "",
        meta: { label: "Correlativo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Correlativo" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          const serie = serieByTipoId.get(tipo.id);

          if (serie) {
            return (
              <button
                type="button"
                onClick={() => handleOpenTipoConfig(tipo, "correlativo")}
                className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors hover:bg-muted/70"
                title={`Configurar serie: ${serie.nombre} (${serie.formato})`}
              >
                <Badge
                  variant="secondary"
                  className={cn(
                    "h-5 gap-1 px-1.5 font-mono text-[10px] font-semibold",
                    !serie.activo && "opacity-60 line-through",
                  )}
                >
                  <Hash className="size-2.5 text-emerald-600 dark:text-emerald-400" />
                  {serie.proximoCodigo}
                </Badge>
                {serie.activo && !serie.permitirManual && (
                  <Badge
                    variant="outline"
                    className="h-4.5 border-amber-500/35 bg-amber-500/10 px-1 text-[9px] font-medium text-amber-700 dark:text-amber-400"
                  >
                    Solo auto
                  </Badge>
                )}
              </button>
            );
          }

          return (
            <button
              type="button"
              onClick={() => handleOpenTipoConfig(tipo, "correlativo")}
              className="inline-flex items-center gap-1 rounded-md border border-dashed border-border/80 px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              title="Configurar serie correlativa para este tipo"
            >
              <Plus className="size-2.5" />
              {tipo.prefijoCodigo ? `Prefijo ${tipo.prefijoCodigo}` : "Sin serie"}
            </button>
          );
        },
      },
      {
        id: "metadatos",
        accessorFn: (tipo) => (metadatosByTipoId.get(tipo.id) ?? []).length,
        meta: { label: "Metadatos" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Metadatos" />
        ),
        cell: ({ row }) => {
          const tipo = row.original;
          const propios = metadatosByTipoId.get(tipo.id) ?? [];
          const activosPropios = propios.filter((m) => m.activo).length;

          return (
            <button
              type="button"
              onClick={() => handleOpenTipoConfig(tipo, "metadatos")}
              className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors hover:bg-muted/70"
              title={`Gestionar metadatos de ${tipo.nombre}`}
            >
              <Badge
                variant={propios.length > 0 ? "outline" : "secondary"}
                className={cn(
                  "h-5 gap-1 px-1.5 text-[10px] font-medium tabular-nums",
                  propios.length > 0
                    ? "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400"
                    : "text-muted-foreground",
                )}
              >
                <SlidersHorizontal className="size-2.5" />
                {activosPropios}{" "}
                {activosPropios === 1 ? "propio" : "propios"}
              </Badge>
              {activeGlobalMetadatosCount > 0 && (
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  +{activeGlobalMetadatosCount} glob.
                </span>
              )}
            </button>
          );
        },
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
          headerClassName: "w-28 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const tipo = row.original;
          const isToggling = togglingId === tipo.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Configurar tipo, metadatos y correlativo"
                icon={<SlidersHorizontal className="size-3.5" />}
                onClick={() => handleOpenTipoConfig(tipo, "general")}
              />
              <ActionIconButton
                label={tipo.activo ? "Desactivar tipo" : "Activar tipo"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(tipo)}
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
    [
      activeGlobalMetadatosCount,
      handleOpenTipoConfig,
      handleToggleActive,
      metadatosByTipoId,
      serieByTipoId,
      togglingId,
    ],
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

      <GlobalConfigBar
        globalMetadatos={globalMetadatos}
        expedienteSerie={expedienteSerie}
        documentoGenericSerie={documentoGenericSerie}
        isLoading={metadatosQuery.isLoading || correlativosQuery.isLoading}
        onOpenGlobalMetadatos={() => setActiveGlobalPanel("metadatos")}
        onOpenGlobalCorrelativos={() => setActiveGlobalPanel("correlativos")}
      />

      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar tipo, código o correlativo..."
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
                description="Define tipos con políticas de retención, metadatos propios y series correlativas."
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

      {/* Dialog para crear nuevo tipo documental */}
      <Dialog
        open={createOpen}
        onOpenChange={(next) => {
          if (!next && !createMutation.isPending) {
            setCreateOpen(false);
          }
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Nuevo tipo documental</DialogTitle>
            <DialogDescription>
              Define el código y política de retención. Luego podrás agregar sus
              metadatos y serie correlativa.
            </DialogDescription>
          </DialogHeader>

          {createOpen && (
            <TipoDocumentalForm
              key="new-tipo"
              tipo={null}
              isSubmitting={createMutation.isPending}
              errorMessage={createError}
              inDialog
              onCancel={() => setCreateOpen(false)}
              onSubmit={handleCreateSubmit}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Sheet lateral para configurar un tipo documental (General / Metadatos / Correlativo) */}
      <TipoConfigSheet
        tipo={selectedTipo}
        activeSubTab={selectedSubTab}
        metadatosPropios={
          selectedTipo ? (metadatosByTipoId.get(selectedTipo.id) ?? []) : []
        }
        metadatosGlobales={globalMetadatos}
        serie={selectedTipo ? (serieByTipoId.get(selectedTipo.id) ?? null) : null}
        documentoGenericSerie={documentoGenericSerie}
        onSubTabChange={setSelectedSubTab}
        onClose={() => setSelectedTipoId(null)}
        onOpenGlobalMetadatos={() => {
          setSelectedTipoId(null);
          setActiveGlobalPanel("metadatos");
        }}
      />

      {/* Sheets de Configuración Global */}
      <GlobalMetadatosSheet
        open={activeGlobalPanel === "metadatos"}
        campos={globalMetadatos}
        onOpenChange={(open) =>
          setActiveGlobalPanel(open ? "metadatos" : null)
        }
      />

      <GlobalCorrelativosSheet
        open={activeGlobalPanel === "correlativos"}
        expedienteSerie={expedienteSerie}
        documentoGenericSerie={documentoGenericSerie}
        onOpenChange={(open) =>
          setActiveGlobalPanel(open ? "correlativos" : null)
        }
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar tipo documental"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}" del catálogo? También se eliminarán sus metadatos y serie correlativa asociados; los documentos existentes conservarán sus valores.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const targetId = deleting.id;
          const targetName = deleting.nombre;
          deleteMutation.mutate(targetId, {
            onSuccess: () => {
              if (selectedTipoId === targetId) {
                setSelectedTipoId(null);
              }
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
