import { FileType, Plus } from "lucide-react";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  SearchInput,
} from "@/components/common";
import { Button } from "@/components/ui/button";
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
import { toast } from "@/lib/toast";
import {
  COMPACT_SEARCH_CLASS,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  StatusFilterPills,
} from "@/modules/catalogos/components/CatalogosUi";
import { TipoConfigSheet } from "@/modules/catalogos/components/TipoConfigSheet";
import { TipoDocumentalForm } from "@/modules/catalogos/components/TipoDocumentalForm";
import { type RetentionFilter } from "@/modules/catalogos/components/tipos-documentales-tab/RetentionFilter";
import { useTiposDocumentalesTabState } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabState";
import { useTiposDocumentalesTabActions } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabActions";
import { useTiposDocumentalesTabEffects } from "@/modules/catalogos/hooks/tipos-documentales-tab/useTiposDocumentalesTabEffects";
import { TiposDocumentalesCard } from "@/modules/catalogos/components/tipos-documentales-tab/TiposDocumentalesCard";

export function TiposDocumentalesTab({ siteId }: { siteId?: string }) {
  const m0 = useTiposDocumentalesTabState({ siteId });
  const m1 = useTiposDocumentalesTabActions();
  const m2 = useTiposDocumentalesTabEffects(m0);
  const {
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
    handleCreateSubmit,
  } = m0;
  const { alertaColumns } = m1;
  const { tipoColumns, hasAlerts, hasFilters } = m2;

  return (
    <div className="space-y-3">
      {hasAlerts && alertas && (
        <TiposDocumentalesCard
          alertas={alertas}
          setAlertsExpanded={setAlertsExpanded}
          alertsExpanded={alertsExpanded}
          alertaColumns={alertaColumns}
        />
      )}

      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar tipo, código o prefijo..."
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
                description="Define tipos documentales con sus políticas de retención."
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
              Define el código, prefijo y política de retención del tipo
              documental.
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

      {/* Sheet lateral para editar un tipo documental */}
      <TipoConfigSheet
        tipo={selectedTipo}
        onClose={() => setSelectedTipoId(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar tipo documental"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}" del catálogo? Los documentos existentes conservarán sus valores.`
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
