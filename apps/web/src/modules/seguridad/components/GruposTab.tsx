import { CheckCircle2, FolderTree, Plus, X } from "lucide-react";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorAlert,
  SearchInput,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { GrupoDetailDialog } from "@/modules/seguridad/components/GrupoDetailDialog";
import { GrupoFormDialog } from "@/modules/seguridad/components/GrupoFormDialog";
import { type GruposTabProps } from "@/modules/seguridad/components/grupos-tab/GruposTabProps";
import { useGruposTabModel } from "@/modules/seguridad/hooks/grupos-tab/useGruposTabModel";

export function GruposTab({ availableRoles }: GruposTabProps) {
  const gestionadoEnAd = useGestionadoEnAd();
  const m0 = useGruposTabModel();
  const {
    search,
    setSearch,
    isFormOpen,
    setIsFormOpen,
    editingGrupo,
    setEditingGrupo,
    defaultParentId,
    setDefaultParentId,
    managingGrupo,
    setManagingGrupo,
    deletingGrupo,
    setDeletingGrupo,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    gruposQuery,
    createMutation,
    updateMutation,
    deleteMutation,
    grupos,
    flatGrupos,
    columns,
  } = m0;

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccess}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-5 shrink-0 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-900 dark:text-emerald-300"
            onClick={() => setActionSuccess(null)}
            aria-label="Cerrar notificación"
          >
            <X className="size-3" />
          </Button>
        </div>
      )}

      <Card className="gap-0 border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar grupo por nombre..."
            className="w-full sm:w-64 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5"
          />
          {!gestionadoEnAd && (
            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setEditingGrupo(null);
                setDefaultParentId(null);
                setIsFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 size-3.5" />
              Nuevo grupo
            </Button>
          )}
        </div>

        <CardContent className="p-3">
          <DataTable
            columns={columns}
            data={flatGrupos}
            getRowId={(item) => item.id}
            initialPageSize={20}
            isLoading={gruposQuery.isLoading}
            errorMessage={
              gruposQuery.isError ? getApiErrorMessage(gruposQuery.error) : null
            }
            showColumnToggle={false}
            tableClassName="[&_th]:h-8 [&_td]:py-1.5"
            emptyState={
              <EmptyState
                icon={<FolderTree className="size-8" />}
                title="No hay grupos creados"
                description="Crea grupos por gerencia o unidad para asignar permisos y miembros de forma centralizada."
              />
            }
          />
        </CardContent>
      </Card>

      <GrupoFormDialog
        open={isFormOpen}
        editingGrupo={editingGrupo}
        defaultParentId={defaultParentId}
        availableGrupos={grupos}
        availableRoles={availableRoles}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) {
            setEditingGrupo(null);
            setDefaultParentId(null);
          }
        }}
        onCreate={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: (created) => {
              setIsFormOpen(false);
              setDefaultParentId(null);
              setActionError(null);
              const alfrescoNote =
                created.alfrescoSynced === true
                  ? " y sincronizado con Alfresco"
                  : created.alfrescoSynced === false
                    ? " (Alfresco no disponible para sincronización automática)"
                    : "";
              setActionSuccess(
                `Grupo "${created.path}" creado en Keycloak${alfrescoNote}.`,
              );
            },
            onError: (error) => setActionError(getApiErrorMessage(error)),
          })
        }
        onUpdate={(id, name) =>
          updateMutation.mutate(
            { id, payload: { name } },
            {
              onSuccess: (updated) => {
                setIsFormOpen(false);
                setEditingGrupo(null);
                setActionError(null);
                const alfrescoNote =
                  updated.alfrescoSynced === true
                    ? " y sincronizado con Alfresco"
                    : updated.alfrescoSynced === false
                      ? " (no se pudo sincronizar en Alfresco)"
                      : "";
                setActionSuccess(
                  `Grupo renombrado a "${updated.name}"${alfrescoNote}.`,
                );
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <GrupoDetailDialog
        grupo={managingGrupo}
        availableRoles={availableRoles}
        onClose={() => setManagingGrupo(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingGrupo)}
        title={`Eliminar grupo ${deletingGrupo?.name ?? ""}`}
        description="El grupo y sus subgrupos serán eliminados de Keycloak y de Alfresco. Los usuarios miembros conservarán sus cuentas pero perderán los permisos heredados de este grupo."
        confirmLabel="Eliminar grupo"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingGrupo(null)}
        onConfirm={() => {
          if (!deletingGrupo) return;
          deleteMutation.mutate(deletingGrupo.id, {
            onSuccess: () => {
              const name = deletingGrupo.name;
              setDeletingGrupo(null);
              setActionError(null);
              setActionSuccess(
                `Grupo "${name}" eliminado de Keycloak y sincronizado en Alfresco.`,
              );
            },
            onError: (error) => {
              setDeletingGrupo(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </div>
  );
}
