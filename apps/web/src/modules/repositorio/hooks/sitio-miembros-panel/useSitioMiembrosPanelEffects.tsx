import { Trash2 } from "lucide-react";
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AlfrescoSiteRole } from "@/modules/repositorio/types/sitios.types";
import {
  SITE_ROLE_META,
  SITE_ROLE_OPTIONS,
  getInitials,
} from "@/modules/repositorio/components/sitio-miembros-panel/SitioMiembrosPanel.shared";
import { useSitioMiembrosPanelState } from "@/modules/repositorio/hooks/sitio-miembros-panel/useSitioMiembrosPanelState";

type PersonMemberItem = ReturnType<
  typeof useSitioMiembrosPanelState
>["personMembers"][number];

export function useSitioMiembrosPanelEffects(
  m0: ReturnType<typeof useSitioMiembrosPanelState>,
) {
  const { isBusy, handleUpdateUserRole, handleRemoveUser } = m0;
  const personColumns = useMemo<DataTableColumnDef<PersonMemberItem>[]>(
    () => [
      {
        id: "usuario",
        accessorFn: (member) =>
          `${member.displayName} ${member.id} ${member.email ?? ""}`,
        meta: {
          label: "Usuario",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <div className="flex items-center gap-2.5">
              <Avatar size="sm" className="border border-border/70">
                <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                  {getInitials(member.displayName, member.id)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-foreground">
                  <span className="truncate">{member.displayName}</span>
                  {member.enabled === false && (
                    <Badge
                      variant="outline"
                      className="h-4 border-border bg-muted/60 px-1.5 text-[10px] font-normal text-muted-foreground"
                    >
                      Deshabilitado
                    </Badge>
                  )}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  <span className="font-mono">@{member.id}</span>
                  {member.email ? ` · ${member.email}` : ""}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "role",
        meta: {
          label: "Rol",
          headerClassName: "h-8 w-48 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Rol" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <Select
              value={member.role}
              onValueChange={(value) =>
                handleUpdateUserRole(member.id, value as AlfrescoSiteRole)
              }
              disabled={isBusy}
            >
              <SelectTrigger className="h-8 w-full min-w-[155px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SITE_ROLE_OPTIONS.map((role) => (
                  <SelectItem key={role} value={role}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          SITE_ROLE_META[role].dotClass,
                        )}
                      />
                      {SITE_ROLE_META[role].short}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Quitar",
          headerClassName: "h-8 w-12 text-right text-xs",
          cellClassName: "py-2 text-right",
        },
        header: "Quitar",
        cell: ({ row }) => {
          const member = row.original;
          return (
            <ActionIconButton
              label={`Quitar usuario ${member.id}`}
              icon={<Trash2 className="size-3.5" />}
              destructive
              disabled={isBusy}
              onClick={() => handleRemoveUser(member.id, member.displayName)}
            />
          );
        },
      },
    ],
    [handleRemoveUser, handleUpdateUserRole, isBusy],
  );

  return { personColumns };
}
