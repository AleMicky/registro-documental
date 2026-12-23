import { useCallback, useMemo, useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  usePapeleraQuery,
  usePurgeDeletedNodeMutation,
  useRestoreDeletedNodeMutation,
} from "@/modules/repositorio/hooks/usePapelera";
import type { DeletedNodeItem } from "@/modules/repositorio/types/papelera.types";
import { type TrashTypeFilter } from "@/modules/repositorio/components/papelera-tab/TrashTypeFilter";

export function usePapeleraTabState() {
  const [typeFilter, setTypeFilter] = useState<TrashTypeFilter>("ALL");
  const [purgingNode, setPurgingNode] = useState<DeletedNodeItem | null>(null);
  const [bulkPurgeTargets, setBulkPurgeTargets] = useState<{
    nodes: DeletedNodeItem[];
    clearSelection: () => void;
  } | null>(null);
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const papeleraQuery = usePapeleraQuery(0, 100);
  const restoreMutation = useRestoreDeletedNodeMutation();
  const purgeMutation = usePurgeDeletedNodeMutation();
  const allItems = useMemo(
    () => papeleraQuery.data?.items ?? [],
    [papeleraQuery.data?.items],
  );
  const folderCount = useMemo(
    () => allItems.filter((item) => item.isFolder).length,
    [allItems],
  );
  const fileCount = allItems.length - folderCount;
  const totalRecoverableBytes = useMemo(
    () =>
      allItems.reduce((acc, item) => acc + (item.content?.sizeInBytes ?? 0), 0),
    [allItems],
  );
  const filteredItems = useMemo(() => {
    if (typeFilter === "FOLDER") return allItems.filter((i) => i.isFolder);
    if (typeFilter === "FILE") return allItems.filter((i) => !i.isFolder);
    return allItems;
  }, [allItems, typeFilter]);
  const isBusy =
    isBulkBusy || restoreMutation.isPending || purgeMutation.isPending;
  const handleRestore = useCallback(
    (node: DeletedNodeItem) => {
      setActionError(null);
      restoreMutation.mutate(node.id, {
        onSuccess: () => {
          toast.success(
            "Elemento restaurado",
            `"${node.name}" volvió a su ubicación original en Alfresco.`,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      });
    },
    [restoreMutation],
  );
  const handleBulkRestore = useCallback(
    async (nodes: DeletedNodeItem[], clearSelection: () => void) => {
      if (nodes.length === 0) return;
      setActionError(null);
      setIsBulkBusy(true);
      try {
        const results = await Promise.allSettled(
          nodes.map((node) => restoreMutation.mutateAsync(node.id)),
        );
        const okCount = results.filter((r) => r.status === "fulfilled").length;
        const failCount = results.length - okCount;
        clearSelection();
        if (failCount === 0) {
          toast.success(
            `${okCount} elemento(s) restaurado(s)`,
            "Los elementos volvieron a su ubicación original en Alfresco.",
          );
        } else {
          toast.warning(
            `Restauración parcial (${okCount}/${results.length})`,
            `${failCount} elemento(s) no pudieron restaurarse.`,
          );
        }
      } finally {
        setIsBulkBusy(false);
      }
    },
    [restoreMutation],
  );
  const handleBulkPurgeConfirm = async () => {
    if (!bulkPurgeTargets) return;
    const { nodes, clearSelection } = bulkPurgeTargets;
    setActionError(null);
    setIsBulkBusy(true);
    try {
      const results = await Promise.allSettled(
        nodes.map((node) => purgeMutation.mutateAsync(node.id)),
      );
      const okCount = results.filter((r) => r.status === "fulfilled").length;
      const failCount = results.length - okCount;
      clearSelection();
      setBulkPurgeTargets(null);
      if (failCount === 0) {
        toast.success(
          `${okCount} elemento(s) purgado(s) definitivamente`,
          "El espacio ocupado ha sido liberado.",
        );
      } else {
        toast.warning(
          `Purga parcial (${okCount}/${results.length})`,
          `${failCount} elemento(s) no pudieron purgarse.`,
        );
      }
    } finally {
      setIsBulkBusy(false);
    }
  };

  return {
    typeFilter,
    setTypeFilter,
    purgingNode,
    setPurgingNode,
    bulkPurgeTargets,
    setBulkPurgeTargets,
    isBulkBusy,
    actionError,
    setActionError,
    papeleraQuery,
    purgeMutation,
    allItems,
    folderCount,
    fileCount,
    totalRecoverableBytes,
    filteredItems,
    isBusy,
    handleRestore,
    handleBulkRestore,
    handleBulkPurgeConfirm,
  };
}
