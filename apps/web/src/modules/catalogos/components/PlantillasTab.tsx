import { FolderKanban, Plus } from "lucide-react";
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
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  COMPACT_SEARCH_CLASS,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  StatusFilterPills,
} from "@/modules/catalogos/components/CatalogosUi";
import { PlantillaFormBody } from "@/modules/catalogos/components/plantillas-tab/PlantillaFormBody";
import { usePlantillasTabState } from "@/modules/catalogos/hooks/plantillas-tab/usePlantillasTabState";
import { usePlantillasTabActions } from "@/modules/catalogos/hooks/plantillas-tab/usePlantillasTabActions";

export function PlantillasTab() {
  const m0 = usePlantillasTabState();
  const m1 = usePlantillasTabActions(m0);
  const {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    formOpen,
    setFormOpen,
    editing,
    deleting,
    setDeleting,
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
  } = m0;
  const { columns, hasFilters } = m1;

  return (
    <div className="space-y-3">
      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar plantilla o subcarpeta..."
                className={COMPACT_SEARCH_CLASS}
              />
              <StatusFilterPills
                value={statusFilter}
                onChange={setStatusFilter}
                totalCount={items.length}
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
              Nueva plantilla
            </Button>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={filteredItems}
          getRowId={(pl) => pl.id}
          isLoading={plantillasQuery.isLoading}
          errorMessage={
            plantillasQuery.isError
              ? getApiErrorMessage(plantillasQuery.error)
              : null
          }
          showColumnToggle={false}
          tableClassName={COMPACT_TABLE_CLASS}
          emptyState={
            hasFilters && items.length > 0 ? (
              <EmptyState
                icon={<FolderKanban className="size-6" />}
                title="Sin plantillas coincidentes"
                description="Ajusta la búsqueda o el filtro de estado."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<FolderKanban className="size-6" />}
                title="No hay plantillas creadas"
                description="Crea plantillas de subcarpetas y herencia ACL para aplicarlas desde Repositorio."
                action={
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleOpenCreate}
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Crear primera plantilla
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
        <DialogContent className="w-[95vw] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Editar plantilla: ${editing.nombre}`
                : "Nueva plantilla de carpetas"}
            </DialogTitle>
            <DialogDescription>
              Subcarpetas que se crearán automáticamente en Alfresco al aplicar
              la plantilla.
            </DialogDescription>
          </DialogHeader>

          {formOpen && (
            <PlantillaFormBody
              key={editing?.id ?? "new-plantilla"}
              plantilla={editing}
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              errorMessage={formError}
              onClose={() => setFormOpen(false)}
              onSubmit={(values) => {
                setFormError(null);
                const estructura = values.estructura.map((node) => ({
                  name: node.name,
                  title: node.title || undefined,
                  breakInheritance: node.breakInheritance || undefined,
                }));

                if (editing) {
                  updateMutation.mutate(
                    {
                      id: editing.id,
                      payload: {
                        nombre: values.nombre,
                        descripcion: values.descripcion,
                        activo: values.activo,
                        estructura,
                      },
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Plantilla actualizada", values.nombre);
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                } else {
                  createMutation.mutate(
                    {
                      nombre: values.nombre,
                      descripcion: values.descripcion || undefined,
                      activo: values.activo,
                      estructura,
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Plantilla creada", values.nombre);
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
        title="Eliminar plantilla"
        description={
          deleting ? `¿Eliminar la plantilla "${deleting.nombre}"?` : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const targetName = deleting.nombre;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Plantilla eliminada", targetName);
              setDeleting(null);
            },
            onError: (err) => {
              toast.error(
                "Error al eliminar plantilla",
                getApiErrorMessage(err),
              );
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
