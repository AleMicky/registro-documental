import { Trash2, Users } from "lucide-react";
import { useMemo } from "react";
import {
  ActionIconButton,
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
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
} from "@/modules/repositorio/components/sitio-miembros-panel/SitioMiembrosPanel.shared";
import { useSitioMiembrosPanelState } from "@/modules/repositorio/hooks/sitio-miembros-panel/useSitioMiembrosPanelState";

type GroupMemberItem = ReturnType<
  typeof useSitioMiembrosPanelState
>["groupMembers"][number];

export function useSitioMiembrosPanelActions(
  m0: ReturnType<typeof useSitioMiembrosPanelState>,
) {
  const { isBusy, handleUpdateGroupRole, handleRemoveGroup } = m0;
  const groupColumns = useMemo<DataTableColumnDef<GroupMemberItem>[]>(
    () => [
      {
        id: "grupo",
        accessorFn: (member) => `${member.displayName} ${member.id}`,
        meta: {
          label: "Grupo",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Grupo" />
        ),
        cell: ({ row }) => {
          const member = row.original;
          return (
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Users className="size-3.5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {member.displayName}
                </div>
                <div className="truncate font-mono text-[10px] text-muted-foreground">
                  {member.id}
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
                handleUpdateGroupRole(member.id, value as AlfrescoSiteRole)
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
              label={`Quitar grupo ${member.displayName}`}
              icon={<Trash2 className="size-3.5" />}
              destructive
              disabled={isBusy}
              onClick={() => handleRemoveGroup(member.id, member.displayName)}
            />
          );
        },
      },
    ],
    [handleRemoveGroup, handleUpdateGroupRole, isBusy],
  );

  return { groupColumns };
}
