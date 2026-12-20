import {
  Download,
  KeyRound,
  Pencil,
  Shield,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  SearchInput,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  useCreateUsuarioMutation,
  useDeleteUsuarioMutation,
  useResetUsuarioPasswordMutation,
  useUpdateUsuarioMutation,
  useUsuariosQuery,
} from "../hooks/useSeguridad";
import type {
  SeguridadGrupo,
  SeguridadRol,
  SeguridadUsuario,
} from "../types/seguridad.types";
import { CreateUsuarioDialog } from "./CreateUsuarioDialog";
import { EditUsuarioDialog } from "./EditUsuarioDialog";
import { ImportAlfrescoUsersDialog } from "./ImportAlfrescoUsersDialog";
import { ResetPasswordDialog } from "./ResetPasswordDialog";
import { UsuarioAccessDialog } from "./UsuarioAccessDialog";
import { UsuarioTwoFactorDialog } from "./UsuarioTwoFactorDialog";

interface UsuariosTabProps {
  currentUserId: string;
  availableRoles: SeguridadRol[];
  availableGrupos: SeguridadGrupo[];
}

export function UsuariosTab({
  currentUserId,
  availableRoles,
  availableGrupos,
}: UsuariosTabProps) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editing, setEditing] = useState<SeguridadUsuario | null>(null);
  const [managingAccess, setManagingAccess] = useState<SeguridadUsuario | null>(
    null,
  );
  const [managingTwoFactor, setManagingTwoFactor] =
    useState<SeguridadUsuario | null>(null);
  const [resettingPassword, setResettingPassword] =
    useState<SeguridadUsuario | null>(null);
  const [deleting, setDeleting] = useState<SeguridadUsuario | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const usuariosQuery = useUsuariosQuery({
    page,
    limit: 15,
    search: search.trim() || undefined,
    enabled:
      statusFilter === "ALL"
        ? undefined
        : statusFilter === "ENABLED",
  });

  const createMutation = useCreateUsuarioMutation();
  const updateMutation = useUpdateUsuarioMutation();
  const resetPasswordMutation = useResetUsuarioPasswordMutation();
  const deleteMutation = useDeleteUsuarioMutation();

  const items = usuariosQuery.data?.data ?? [];
  const meta = usuariosQuery.data?.meta;

  const columns = useMemo<DataTableColumnDef<SeguridadUsuario>[]>(
    () => [
      {
        accessorKey: "username",
        meta: {
          label: "Usuario",
          cellClassName: "font-mono text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => {
          const usuario = row.original;
          const isSelf = usuario.id === currentUserId;
          return (
            <div className="flex items-center gap-1.5">
              <span>{usuario.username}</span>
              {isSelf && (
                <Badge variant="outline" className="text-[10px]">
                  Tú
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "fullName",
        meta: { label: "Nombre completo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre completo" />
        ),
        cell: ({ row }) => row.original.fullName,
      },
      {
        accessorKey: "email",
        meta: {
          label: "Correo electrónico",
          cellClassName: "text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Correo electrónico" />
        ),
        cell: ({ row }) => row.original.email || "—",
      },
      {
        accessorKey: "enabled",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => {
          const usuario = row.original;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={usuario.enabled ? "default" : "secondary"}>
                {usuario.enabled ? "Habilitado" : "Deshabilitado"}
              </Badge>
              {usuario.requiredActions.includes("CONFIGURE_TOTP") && (
                <Badge variant="outline" className="text-[10px]">
                  2FA pendiente
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "createdAt",
        meta: {
          label: "Creado",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Creado" />
        ),
        cell: ({ row }) =>
          row.original.createdAt ? formatDate(row.original.createdAt) : "—",
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const usuario = row.original;
          const isSelf = usuario.id === currentUserId;
          return (
            <div className="flex items-center justify-end gap-1">
              <ActionIconButton
                label="Gestionar roles y grupos"
                icon={<Shield className="size-4" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setManagingAccess(usuario);
                }}
              />
              <ActionIconButton
                label="Gestionar doble factor (2FA)"
                icon={<Smartphone className="size-4" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setManagingTwoFactor(usuario);
                }}
              />
              <ActionIconButton
                label="Restablecer contraseña"
                icon={<KeyRound className="size-4" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setResettingPassword(usuario);
                }}
              />
              <ActionIconButton
                label="Editar usuario"
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setEditing(usuario);
                }}
              />
              <ActionIconButton
                label={
                  isSelf
                    ? "No puedes eliminar tu propia cuenta"
                    : "Eliminar usuario"
                }
                icon={<Trash2 className="size-4" />}
                destructive
                disabled={isSelf || deleteMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setDeleting(usuario);
                }}
              />
            </div>
          );
        },
      },
    ],
    [currentUserId, deleteMutation.isPending],
  );

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <DataTableCard
        title="Usuarios de Keycloak"
        description={
          meta
            ? `${meta.total} usuario(s) encontrado(s)`
            : "Cargando usuarios..."
        }
        filters={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
              <SearchInput
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                placeholder="Buscar por usuario, nombre o correo..."
                className="sm:w-72 lg:w-80"
              />
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="sm:w-44">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos los estados</SelectItem>
                  <SelectItem value="ENABLED">Solo habilitados</SelectItem>
                  <SelectItem value="DISABLED">Solo deshabilitados</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setIsImportOpen(true);
                }}
              >
                <Download className="mr-2 size-4" />
                Importar de Alfresco
              </Button>
              <Button
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setIsCreateOpen(true);
                }}
              >
                <UserPlus className="mr-2 size-4" />
                Nuevo usuario
              </Button>
            </div>
          </div>
        }
        isLoading={usuariosQuery.isLoading}
        errorMessage={
          usuariosQuery.isError
            ? getApiErrorMessage(usuariosQuery.error)
            : null
        }
      >
        <DataTable
          columns={columns}
          data={items}
          getRowId={(usuario) => usuario.id}
          enableRowSelection={(row) => row.original.id !== currentUserId}
          serverPagination={
            meta ? { meta, onPageChange: setPage } : undefined
          }
          emptyState={
            <EmptyState
              icon={<Users className="size-10" />}
              title="No se encontraron usuarios"
              description="Crea un nuevo usuario o ajusta los criterios de búsqueda."
            />
          }
        />
      </DataTableCard>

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
