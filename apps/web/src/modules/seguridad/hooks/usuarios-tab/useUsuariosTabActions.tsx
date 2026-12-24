import {
  KeyRound,
  MoreHorizontal,
  Pencil,
  Shield,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useGestionadoEnAd } from "@/modules/seguridad/hooks/useAcceso";
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate } from "@/lib/format";
import type { SeguridadUsuario } from "@/modules/seguridad/types/usuarios.types";
import {
  type UsuariosTabProps,
  getUserInitials,
} from "@/modules/seguridad/components/usuarios-tab/UsuariosTab.shared";
import { useUsuariosTabState } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabState";

export function useUsuariosTabActions(
  { currentUserId }: UsuariosTabProps,
  m0: ReturnType<typeof useUsuariosTabState>,
) {
  const {
    setEditing,
    setManagingAccess,
    setManagingTwoFactor,
    setResettingPassword,
    setDeleting,
    setActionError,
    setActionSuccess,
    deleteMutation,
  } = m0;
  const gestionadoEnAd = useGestionadoEnAd();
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
              {!gestionadoEnAd && (
                <ActionIconButton
                  label="Editar usuario"
                  icon={<Pencil className="size-3.5" />}
                  onClick={() => {
                    setActionError(null);
                    setActionSuccess(null);
                    setEditing(usuario);
                  }}
                />
              )}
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
                  {!gestionadoEnAd && (
                    <>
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
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [currentUserId, deleteMutation.isPending, gestionadoEnAd],
  );

  return { columns };
}
