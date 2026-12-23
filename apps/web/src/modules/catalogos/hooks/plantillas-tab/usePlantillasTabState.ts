import { useCallback, useMemo, useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreatePlantillaMutation,
  useDeletePlantillaMutation,
  usePlantillasQuery,
  useUpdatePlantillaMutation,
} from "@/modules/catalogos/hooks/usePlantillas";
import type { CatPlantillaCarpeta } from "@/modules/catalogos/types/plantillas.types";
import { type ActiveStatusFilter } from "@/modules/catalogos/components/CatalogosUi";

export function usePlantillasTabState() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatPlantillaCarpeta | null>(null);
  const [deleting, setDeleting] = useState<CatPlantillaCarpeta | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const plantillasQuery = usePlantillasQuery(false);
  const createMutation = useCreatePlantillaMutation();
  const updateMutation = useUpdatePlantillaMutation();
  const deleteMutation = useDeletePlantillaMutation();
  const items = useMemo(
    () => plantillasQuery.data ?? [],
    [plantillasQuery.data],
  );
  const activeCount = useMemo(
    () => items.filter((p) => p.activo).length,
    [items],
  );
  const inactiveCount = items.length - activeCount;
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((pl) => {
      if (statusFilter === "ACTIVE" && !pl.activo) return false;
      if (statusFilter === "INACTIVE" && pl.activo) return false;
      if (!q) return true;
      return (
        pl.nombre.toLowerCase().includes(q) ||
        (pl.descripcion ?? "").toLowerCase().includes(q) ||
        pl.estructura.some((n) => n.name.toLowerCase().includes(q))
      );
    });
  }, [items, search, statusFilter]);
  const handleOpenCreate = useCallback(() => {
    setFormError(null);
    setEditing(null);
    setFormOpen(true);
  }, []);
  const handleToggleActive = useCallback(
    (plantilla: CatPlantillaCarpeta) => {
      setTogglingId(plantilla.id);
      const nextActive = !plantilla.activo;
      updateMutation.mutate(
        { id: plantilla.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Plantilla activada" : "Plantilla desactivada",
              plantilla.nombre,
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

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    formOpen,
    setFormOpen,
    editing,
    setEditing,
    deleting,
    setDeleting,
    togglingId,
    formError,
    setFormError,
    plantillasQuery,
    createMutation,
    updateMutation,
    deleteMutation,
    items,
    activeCount,
    inactiveCount,
    filteredItems,
    handleOpenCreate,
    handleToggleActive,
  };
}
