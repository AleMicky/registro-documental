import { useMemo, useState } from "react";
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { getApiErrorMessage } from "@/lib/api";
import {
  useEjecutarReconciliacionMutation,
  useReconciliacionQuery,
} from "@/modules/seguridad/hooks/useAlfrescoSync";
import type {
  ReconciliacionEjecutarResult,
  ReconciliacionGroupIssue,
  ReconciliacionMembershipIssue,
  ReconciliacionUserIssue,
} from "@/modules/seguridad/types/alfresco-sync.types";

export function useReconciliacionTabModel() {
  const [lastReport, setLastReport] =
    useState<ReconciliacionEjecutarResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = useReconciliacionQuery();
  const repairMutation = useEjecutarReconciliacionMutation();
  const handleRepair = () => {
    repairMutation.mutate(undefined, {
      onSuccess: (report) => {
        setLastReport(report);
        setActionError(null);
      },
      onError: (err) => setActionError(getApiErrorMessage(err)),
    });
  };
  const data = query.data;
  const totalIssues =
    (data?.userIssues.length ?? 0) +
    (data?.groupIssues.length ?? 0) +
    (data?.membershipIssues.length ?? 0);
  const membershipColumns = useMemo<
    DataTableColumnDef<ReconciliacionMembershipIssue>[]
  >(
    () =>
      (
        [
          ["groupName", "Grupo"],
          ["username", "Usuario"],
          ["issueType", "Al reparar"],
        ] as const
      ).map(([key, title]) => ({
        accessorKey: key,
        meta: {
          label: title,
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 text-xs whitespace-normal",
        },
        header: title,
        cell: ({ row }) =>
          key !== "issueType"
            ? row.original[key]
            : row.original.issueType === "missing_member"
              ? "Se agregará en Alfresco"
              : "Se quitará de Alfresco",
      })),
    [],
  );
  const groupColumns = useMemo<DataTableColumnDef<ReconciliacionGroupIssue>[]>(
    () => [
      {
        accessorKey: "path",
        meta: {
          label: "Grupo Keycloak",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 text-xs font-medium",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Grupo Keycloak" />
        ),
        cell: ({ row }) => row.original.path,
      },
      {
        accessorKey: "alfrescoGroupId",
        meta: {
          label: "ID Alfresco",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 font-mono text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="ID Alfresco" />
        ),
        cell: ({ row }) => row.original.alfrescoGroupId,
      },
      {
        accessorKey: "issueType",
        meta: {
          label: "Diagnóstico",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2",
        },
        header: "Diagnóstico",
        cell: ({ row }) => (
          <Badge variant="destructive" className="text-[10px]">
            {row.original.issueType === "name_mismatch"
              ? "Nombre distinto"
              : "No existe en Alfresco"}
          </Badge>
        ),
      },
    ],
    [],
  );
  const userColumns = useMemo<DataTableColumnDef<ReconciliacionUserIssue>[]>(
    () => [
      {
        id: "usuario",
        accessorFn: (u) => `${u.fullName} ${u.username} ${u.email}`,
        meta: {
          label: "Usuario",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2 text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Usuario" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.fullName}</div>
            <div className="font-mono text-muted-foreground">
              @{row.original.username}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "keycloakEnabled",
        meta: {
          label: "Keycloak",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Keycloak" />
        ),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={
              row.original.keycloakEnabled
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-border bg-muted/60 text-muted-foreground"
            }
          >
            {row.original.keycloakEnabled ? "Activo" : "Inactivo"}
          </Badge>
        ),
      },
      {
        accessorKey: "alfrescoEnabled",
        meta: {
          label: "Alfresco",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Alfresco" />
        ),
        cell: ({ row }) =>
          row.original.alfrescoEnabled === null ? (
            <span className="text-xs italic text-muted-foreground">
              No existe
            </span>
          ) : (
            <Badge
              variant="outline"
              className={
                row.original.alfrescoEnabled
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-border bg-muted/60 text-muted-foreground"
              }
            >
              {row.original.alfrescoEnabled ? "Activo" : "Inactivo"}
            </Badge>
          ),
      },
      {
        accessorKey: "issueType",
        meta: {
          label: "Diagnóstico",
          headerClassName: "h-8 text-xs",
          cellClassName: "py-2",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Diagnóstico" />
        ),
        cell: ({ row }) => (
          <Badge variant="destructive" className="text-[10px]">
            {row.original.issueType === "missing_in_alfresco"
              ? "Faltante en Alfresco"
              : row.original.issueType === "status_mismatch"
                ? "Estado distinto"
                : "Datos distintos"}
          </Badge>
        ),
      },
    ],
    [],
  );

  return {
    lastReport,
    setLastReport,
    actionError,
    query,
    repairMutation,
    handleRepair,
    data,
    totalIssues,
    groupColumns,
    userColumns,
    membershipColumns,
  };
}
