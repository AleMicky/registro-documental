import {
  CheckCircle2,
  Download,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Shield,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  SearchInput,
  type DataTableColumnDef,
} from "@/components/common";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
} from "../hooks/useUsuarios";
import type { SeguridadGrupo } from "../types/grupos.types";
import type { SeguridadRol } from "../types/roles.types";
import type { SeguridadUsuario } from "../types/usuarios.types";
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

function getUserInitials(fullName: string, username: string): string {
  const cleanName = fullName.trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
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
        accessorKey: "fullName",
        meta: { label: "Usuario" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => {
          const usuario = row.original;
          const isSelf = usuario.id === currentUserId;
          const displayName = usuario.fullName?.trim() || usuario.username;

          return (
            <div className="flex items-center gap-2.5">
              <Avatar size="sm" className="border border-border/70">
                <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                  {getUserInitials(usuario.fullName, usuario.username)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-xs font-medium text-foreground">
                  {displayName}
                </span>
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  @{usuario.username}
                </span>
                {isSelf && (
                  <Badge
                    variant="outline"
                    className="h-4 border-primary/30 bg-primary/8 px-1 text-[10px] font-medium text-primary"
                  >
                    Tú
                  </Badge>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "email",
        meta: {
          label: "Correo",
          cellClassName: "text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Correo" />
        ),
        cell: ({ row }) =>
          row.original.email ? (
            <span className="truncate">{row.original.email}</span>
          ) : (
            <span className="italic text-muted-foreground/60">—</span>
          ),
      },
      {
        accessorKey: "enabled",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => {
          const usuario = row.original;
          const needsTwoFactor =
            usuario.requiredActions.includes("CONFIGURE_TOTP");
          return (
            <div className="flex flex-wrap items-center gap-1">
              {usuario.enabled ? (
                <Badge
                  variant="outline"
                  className="h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                >
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Habilitado
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="h-5 gap-1 border-border bg-muted/60 px-1.5 text-[11px] font-medium text-muted-foreground"
                >
                  <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                  Deshabilitado
                </Badge>
              )}
              {needsTwoFactor && (
                <Badge
                  variant="outline"
                  className="h-5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                >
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
          cellClassName: "text-xs text-muted-foreground tabular-nums",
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
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label="Gestionar roles y grupos"
                icon={<Shield className="size-3.5" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setManagingAccess(usuario);
                }}
              />
              <ActionIconButton
                label="Editar usuario"
                icon={<Pencil className="size-3.5" />}
                onClick={() => {
                  setActionError(null);
                  setActionSuccess(null);
                  setEditing(usuario);
                }}
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label="Más acciones"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setManagingAccess(usuario);
                    }}
                  >
                    <Shield className="size-3.5" />
                    Roles y grupos
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setManagingTwoFactor(usuario);
                    }}
                  >
                    <Smartphone className="size-3.5" />
                    Doble factor (2FA)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setResettingPassword(usuario);
                    }}
                  >
                    <KeyRound className="size-3.5" />
                    Restablecer contraseña
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setEditing(usuario);
                    }}
                  >
                    <Pencil className="size-3.5" />
                    Editar perfil
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isSelf || deleteMutation.isPending}
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setDeleting(usuario);
                    }}
                  >
                    <Trash2 className="size-3.5" />
                    {isSelf ? "Tu propia cuenta" : "Eliminar usuario"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [currentUserId, deleteMutation.isPending],
  );

  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "ALL";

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
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Buscar usuario, nombre o correo..."
              className="w-full sm:w-64 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5"
            />
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-full text-xs sm:w-38">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos los estados</SelectItem>
                <SelectItem value="ENABLED">Habilitados</SelectItem>
                <SelectItem value="DISABLED">Deshabilitados</SelectItem>
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs text-muted-foreground"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setPage(1);
                }}
              >
                <X className="mr-1 size-3" />
                Limpiar
              </Button>
            )}
          </div>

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
                description="Crea un nuevo usuario o ajusta los criterios de búsqueda."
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
