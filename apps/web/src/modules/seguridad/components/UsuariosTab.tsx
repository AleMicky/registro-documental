import { CheckCircle2, Download, UserPlus, Users, X } from "lucide-react";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorAlert,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/api";
import { CreateUsuarioDialog } from "@/modules/seguridad/components/CreateUsuarioDialog";
import { EditUsuarioDialog } from "@/modules/seguridad/components/EditUsuarioDialog";
import { ImportAlfrescoUsersDialog } from "@/modules/seguridad/components/ImportAlfrescoUsersDialog";
import { ResetPasswordDialog } from "@/modules/seguridad/components/ResetPasswordDialog";
import { UsuarioAccessDialog } from "@/modules/seguridad/components/UsuarioAccessDialog";
import { UsuarioTwoFactorDialog } from "@/modules/seguridad/components/UsuarioTwoFactorDialog";
import { type UsuariosTabProps } from "@/modules/seguridad/components/usuarios-tab/UsuariosTab.shared";
import { useUsuariosTabState } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabState";
import { useUsuariosTabActions } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabActions";
import { useUsuariosTabEffects } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabEffects";
import { UsuariosSelect } from "@/modules/seguridad/components/usuarios-tab/UsuariosSelect";

export function UsuariosTab({
  currentUserId,
  availableRoles,
  availableGrupos,
}: UsuariosTabProps) {
  const gestionadoEnAd = useGestionadoEnAd();
  const m0 = useUsuariosTabState();
  const m1 = useUsuariosTabActions(
    { currentUserId, availableRoles, availableGrupos },
    m0,
  );
  const m2 = useUsuariosTabEffects(m0);
  const {
    setPage,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    isCreateOpen,
    setIsCreateOpen,
    isImportOpen,
    setIsImportOpen,
    editing,
    setEditing,
    managingAccess,
    setManagingAccess,
    managingTwoFactor,
    setManagingTwoFactor,
    resettingPassword,
    setResettingPassword,
    deleting,
    setDeleting,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    usuariosQuery,
    createMutation,
    updateMutation,
    resetPasswordMutation,
    deleteMutation,
    items,
    meta,
  } = m0;
  const { columns } = m1;
  const { hasActiveFilters } = m2;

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
          <UsuariosSelect
            search={search}
            setSearch={setSearch}
            setPage={setPage}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            hasActiveFilters={hasActiveFilters}
          />

          {!gestionadoEnAd && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setIsImportOpen(true);
                }}
              >
                <Download className="mr-1.5 size-3.5" />
                Importar Alfresco
              </Button>
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setIsCreateOpen(true);
                }}
              >
                <UserPlus className="mr-1.5 size-3.5" />
                Nuevo usuario
              </Button>
            </div>
          )}
        </div>

        <CardContent className="p-3">
          <DataTable
            columns={columns}
            data={items}
            getRowId={(usuario) => usuario.id}
            isLoading={usuariosQuery.isLoading}
            errorMessage={
              usuariosQuery.isError
                ? getApiErrorMessage(usuariosQuery.error)
                : null
            }
            showColumnToggle={false}
            tableClassName="[&_th]:h-8 [&_td]:py-1.5"
            serverPagination={
              meta ? { meta, onPageChange: setPage } : undefined
            }
            emptyState={
              <EmptyState
                icon={<Users className="size-8" />}
                title="No se encontraron usuarios"
                description={
                  gestionadoEnAd
                    ? "Los usuarios provienen de Active Directory."
                    : "Crea un nuevo usuario o ajusta los criterios de búsqueda."
                }
              />
            }
          />
        </CardContent>
      </Card>

      <CreateUsuarioDialog
        open={isCreateOpen}
        isSubmitting={createMutation.isPending}
        availableRoles={availableRoles}
        availableGrupos={availableGrupos}
        onOpenChange={setIsCreateOpen}
        onSubmit={(payload) =>
          createMutation.mutate(payload, {
            onSuccess: (created) => {
              setIsCreateOpen(false);
              setActionError(null);
              const alfrescoNote =
                created.alfrescoSynced === true
                  ? " y aprovisionado en Alfresco"
                  : created.alfrescoSynced === false
                    ? " (Alfresco no disponible para aprovisionamiento automático)"
                    : "";
              setActionSuccess(
                `Usuario "${created.username}" creado en Keycloak${alfrescoNote}.`,
              );
            },
            onError: (error) => setActionError(getApiErrorMessage(error)),
          })
        }
      />

      <EditUsuarioDialog
        usuario={editing}
        isSelf={editing?.id === currentUserId}
        isSubmitting={updateMutation.isPending}
        onClose={() => setEditing(null)}
        onSubmit={(id, payload) =>
          updateMutation.mutate(
            { id, payload },
            {
              onSuccess: (updated) => {
                setEditing(null);
                setActionError(null);
                const alfrescoNote =
                  updated.alfrescoSynced === true
                    ? " y sincronizado con Alfresco"
                    : updated.alfrescoSynced === false
                      ? " (Alfresco no disponible para sincronización automática)"
                      : "";
                setActionSuccess(
                  `Usuario "${updated.username}" actualizado en Keycloak${alfrescoNote}.`,
                );
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <ResetPasswordDialog
        usuario={resettingPassword}
        isSubmitting={resetPasswordMutation.isPending}
        onClose={() => setResettingPassword(null)}
        onSubmit={(id, payload) =>
          resetPasswordMutation.mutate(
            { id, payload },
            {
              onSuccess: (res) => {
                const username = resettingPassword?.username ?? "";
                setResettingPassword(null);
                setActionError(null);
                const alfrescoNote =
                  res.alfrescoSynced === true
                    ? " y sincronizada con Alfresco"
                    : res.alfrescoSynced === false
                      ? " (no se pudo sincronizar en Alfresco)"
                      : "";
                setActionSuccess(
                  `Contraseña actualizada para "${username}"${alfrescoNote}.`,
                );
              },
              onError: (error) => setActionError(getApiErrorMessage(error)),
            },
          )
        }
      />

      <ImportAlfrescoUsersDialog
        open={isImportOpen}
        availableRoles={availableRoles}
        onOpenChange={setIsImportOpen}
        onImported={(result) => {
          setActionError(null);
          setActionSuccess(
            `Importación desde Alfresco completada: ${result.importedCount} importado(s), ${result.skippedCount} omitido(s), ${result.failedCount} error(es).`,
          );
        }}
      />

      <UsuarioAccessDialog
        usuario={managingAccess}
        availableRoles={availableRoles}
        availableGrupos={availableGrupos}
        onClose={() => setManagingAccess(null)}
      />

      <UsuarioTwoFactorDialog
        usuario={managingTwoFactor}
        onClose={() => setManagingTwoFactor(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Eliminar usuario ${deleting?.username ?? ""}`}
        description="Esta acción eliminará permanentemente la cuenta en Keycloak, revocará su acceso al sistema y deshabilitará su cuenta en Alfresco."
        confirmLabel="Eliminar usuario"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              const username = deleting.username;
              setDeleting(null);
              setActionError(null);
              setActionSuccess(
                `Usuario "${username}" eliminado de Keycloak y dado de baja en Alfresco.`,
              );
            },
            onError: (error) => {
              setDeleting(null);
              setActionError(getApiErrorMessage(error));
            },
          });
        }}
      />
    </div>
  );
}
