import { useCallback, useMemo, useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreateTipoDocumentalMutation,
  useDeleteTipoDocumentalMutation,
  useRetencionAlertasQuery,
  useTiposDocumentalesQuery,
  useUpdateTipoDocumentalMutation,
} from "@/modules/catalogos/hooks/useTiposDocumentales";
import type { TipoDocumentalFormValues } from "@/modules/catalogos/schemas/tipos-documentales.schema";
import {
  type CatTipoDocumental,
  type DisposicionFinal,
} from "@/modules/catalogos/types/tipos-documentales.types";
import { type ActiveStatusFilter } from "@/modules/catalogos/components/CatalogosUi";
import { type RetentionFilter } from "@/modules/catalogos/components/tipos-documentales-tab/RetentionFilter";

export function useTiposDocumentalesTabState({ siteId }: { siteId?: string }) {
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
  const tiposQuery = useTiposDocumentalesQuery(false, true, siteId);
  const alertasQuery = useRetencionAlertasQuery();
  const createMutation = useCreateTipoDocumentalMutation();
  const updateMutation = useUpdateTipoDocumentalMutation();
  const deleteMutation = useDeleteTipoDocumentalMutation();
  const items = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const alertas = alertasQuery.data;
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
      return (
        tipo.nombre.toLowerCase().includes(q) ||
        tipo.codigo.toLowerCase().includes(q) ||
        (tipo.prefijoCodigo ?? "").toLowerCase().includes(q) ||
        (tipo.descripcion ?? "").toLowerCase().includes(q) ||
        (tipo.sinonimos ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, retentionFilter]);
  const handleOpenCreate = useCallback(() => {
    setCreateError(null);
    setCreateOpen(true);
  }, []);
  const handleOpenTipoConfig = useCallback((tipo: CatTipoDocumental) => {
    setSelectedTipoId(tipo.id);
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
  const handleCreateSubmit = (values: TipoDocumentalFormValues) => {
    setCreateError(null);
    const plazo = values.plazoRetencionAnios
      ? Number(values.plazoRetencionAnios)
      : null;
    const disposicion: DisposicionFinal | null =
      values.disposicionFinal === "NONE" ? null : values.disposicionFinal;

    createMutation.mutate(
      {
        siteId: siteId ?? null,
        codigo: values.codigo.toUpperCase(),
        nombre: values.nombre,
        prefijoCodigo: values.prefijoCodigo
          ? values.prefijoCodigo.toUpperCase()
          : undefined,
        descripcion: values.descripcion || undefined,
        sinonimos: values.sinonimos,
        plazoRetencionAnios: plazo,
        disposicionFinal: disposicion,
        activo: values.activo,
      },
      {
        onSuccess: (created) => {
          setCreateOpen(false);
          toast.success("Tipo documental creado", created.nombre);
        },
        onError: (err) => setCreateError(getApiErrorMessage(err)),
      },
    );
  };

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    retentionFilter,
    setRetentionFilter,
    alertsExpanded,
    setAlertsExpanded,
    createOpen,
    setCreateOpen,
    createError,
    deleting,
    setDeleting,
    togglingId,
    selectedTipoId,
    setSelectedTipoId,
    tiposQuery,
    createMutation,
    deleteMutation,
    items,
    alertas,
    selectedTipo,
    activeCount,
    inactiveCount,
    filteredItems,
    handleOpenCreate,
    handleOpenTipoConfig,
    handleToggleActive,
    handleCreateSubmit,
  };
}
