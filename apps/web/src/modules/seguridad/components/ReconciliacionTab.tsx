import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  DataTable,
  DataTableColumnHeader,
  ErrorAlert,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api, getApiErrorMessage } from "@/lib/api";

interface ReconciliacionUserIssue {
  keycloakUserId: string;
  username: string;
  fullName: string;
  email: string;
  keycloakEnabled: boolean;
  alfrescoEnabled: boolean | null;
  issueType: "missing_in_alfresco" | "status_mismatch";
}

interface ReconciliacionGroupIssue {
  keycloakGroupId: string;
  name: string;
  path: string;
  alfrescoGroupId: string;
  issueType: "missing_in_alfresco";
}

interface ReconciliacionPreviewResponse {
  summary: {
    keycloakUsers: number;
    alfrescoUsers: number;
    keycloakGroups: number;
    alfrescoGroups: number;
    usersMissingInAlfresco: number;
    usersStatusMismatch: number;
    groupsMissingInAlfresco: number;
    isInSync: boolean;
  };
  userIssues: ReconciliacionUserIssue[];
  groupIssues: ReconciliacionGroupIssue[];
}

interface ReconciliacionEjecutarResult {
  repairedUsers: number;
  repairedGroups: number;
  repairedMemberships: number;
  failedCount: number;
  items: Array<{
    kind: "user" | "group" | "membership";
    identifier: string;
    status: "repaired" | "failed";
    detail?: string;
  }>;
}

async function fetchReconciliacion(): Promise<ReconciliacionPreviewResponse> {
  const { data } = await api.get<ReconciliacionPreviewResponse>(
    "/seguridad/reconciliacion",
  );
  return data;
}

async function runReconciliacion(): Promise<ReconciliacionEjecutarResult> {
  const { data } = await api.post<ReconciliacionEjecutarResult>(
    "/seguridad/reconciliacion/ejecutar",
  );
  return data;
}

export function ReconciliacionTab() {
  const qc = useQueryClient();
  const [lastReport, setLastReport] =
    useState<ReconciliacionEjecutarResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["seguridad", "reconciliacion"],
    queryFn: fetchReconciliacion,
  });

  const repairMutation = useMutation({
    mutationFn: runReconciliacion,
    onSuccess: (report) => {
      setLastReport(report);
      setActionError(null);
      void qc.invalidateQueries({ queryKey: ["seguridad", "reconciliacion"] });
      void qc.invalidateQueries({ queryKey: ["repositorio", "autoridades"] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err)),
  });

  const data = query.data;
  const totalIssues =
    (data?.userIssues.length ?? 0) + (data?.groupIssues.length ?? 0);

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
        cell: () => (
          <Badge variant="destructive" className="text-[10px]">
            No existe en Alfresco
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
            <div className="text-muted-foreground">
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
            variant={row.original.keycloakEnabled ? "secondary" : "outline"}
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
            <span className="text-xs text-muted-foreground">No existe</span>
          ) : (
            <Badge
              variant={row.original.alfrescoEnabled ? "secondary" : "outline"}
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
              : "Estado distinto"}
          </Badge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {query.isError && <ErrorAlert message={getApiErrorMessage(query.error)} />}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Reconciliación Keycloak ↔ Alfresco
              </CardTitle>
              <CardDescription>
                Detecta y repara usuarios, estados habilitados y grupos que
                quedaron desfasados entre Keycloak y Alfresco.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void query.refetch()}
                disabled={query.isFetching || repairMutation.isPending}
              >
                <RefreshCw className="mr-1.5 size-4" />
                Diagnosticar
              </Button>
              <Button
                size="sm"
                onClick={() => repairMutation.mutate()}
                disabled={
                  query.isLoading ||
                  repairMutation.isPending ||
                  totalIssues === 0
                }
              >
                {repairMutation.isPending ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                ) : (
                  <Wrench className="mr-1.5 size-4" />
                )}
                Reparar ({totalIssues})
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {query.isLoading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Comparando usuarios y grupos entre Keycloak y Alfresco...
            </div>
          ) : data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">
                    Estado general
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                    {data.summary.isInSync ? (
                      <>
                        <CheckCircle2 className="size-4 text-emerald-600" />
                        <span>Sincronizado</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="size-4 text-amber-600" />
                        <span>{totalIssues} diferencia(s)</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">
                    Usuarios faltantes en Alfresco
                  </div>
                  <div className="mt-1 text-xl font-bold">
                    {data.summary.usersMissingInAlfresco}
                  </div>
                </div>

                <div className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">
                    Estados habilitado desfasados
                  </div>
                  <div className="mt-1 text-xl font-bold">
                    {data.summary.usersStatusMismatch}
                  </div>
                </div>

                <div className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">
                    Grupos faltantes en Alfresco
                  </div>
                  <div className="mt-1 text-xl font-bold">
                    {data.summary.groupsMissingInAlfresco}
                  </div>
                </div>
              </div>

              {lastReport && (
                <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-300">
                  Reconciliación completada: {lastReport.repairedGroups} grupo(s)
                  reparados, {lastReport.repairedUsers} usuario(s) reparados,{" "}
                  {lastReport.repairedMemberships} membresía(s) verificadas,{" "}
                  {lastReport.failedCount} error(es).
                </div>
              )}

              {data.groupIssues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Grupos pendientes de sincronizar ({data.groupIssues.length})
                  </h4>
                  <DataTable
                    columns={groupColumns}
                    data={data.groupIssues}
                    getRowId={(g) => g.keycloakGroupId}
                    showColumnToggle={false}
                    searchable={data.groupIssues.length > 5}
                    searchPlaceholder="Filtrar grupos..."
                  />
                </div>
              )}

              {data.userIssues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Usuarios con discrepancias ({data.userIssues.length})
                  </h4>
                  <DataTable
                    columns={userColumns}
                    data={data.userIssues}
                    getRowId={(u) => u.keycloakUserId}
                    showColumnToggle={false}
                    searchable={data.userIssues.length > 5}
                    searchPlaceholder="Filtrar usuarios..."
                  />
                </div>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
