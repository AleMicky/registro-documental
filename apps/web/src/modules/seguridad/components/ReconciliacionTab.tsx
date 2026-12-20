import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  FolderX,
  Loader2,
  RefreshCw,
  UserX,
  Wrench,
  X,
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
import { Skeleton } from "@/components/ui/skeleton";
import { api, getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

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

      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="border-b border-border/70 px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <CardTitle className="text-base">
                Reconciliación Keycloak ↔ Alfresco
              </CardTitle>
              <CardDescription className="text-xs">
                Detecta y repara usuarios, estados habilitados y grupos que
                quedaron desfasados entre Keycloak y Alfresco.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => void query.refetch()}
                disabled={query.isFetching || repairMutation.isPending}
              >
                <RefreshCw
                  className={cn(
                    "mr-1.5 size-4",
                    query.isFetching && "animate-spin",
                  )}
                />
                Diagnosticar
              </Button>
              <Button
                size="sm"
                className="h-9"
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

        <CardContent className="space-y-5 p-5 sm:p-6">
          {query.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2 rounded-lg border p-4">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-7 w-16" />
                </div>
              ))}
            </div>
          ) : data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div
                  className={cn(
                    "rounded-lg border p-4",
                    data.summary.isInSync
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : "border-amber-500/35 bg-amber-500/5",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Estado general
                    </span>
                    <div
                      className={cn(
                        "flex size-7 items-center justify-center rounded-md",
                        data.summary.isInSync
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                      )}
                    >
                      {data.summary.isInSync ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <AlertTriangle className="size-4" />
                      )}
                    </div>
                  </div>
                  <div className="mt-2 text-base font-semibold tracking-tight">
                    {data.summary.isInSync
                      ? "Sincronizado"
                      : `${totalIssues} diferencia(s)`}
                  </div>
                </div>

                <div className="rounded-lg border border-border/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Usuarios faltantes
                    </span>
                    <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <UserX className="size-4" />
                    </div>
                  </div>
                  <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
                    {data.summary.usersMissingInAlfresco}
                  </div>
                </div>

                <div className="rounded-lg border border-border/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Estados desfasados
                    </span>
                    <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <ArrowLeftRight className="size-4" />
                    </div>
                  </div>
                  <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
                    {data.summary.usersStatusMismatch}
                  </div>
                </div>

                <div className="rounded-lg border border-border/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Grupos faltantes
                    </span>
                    <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <FolderX className="size-4" />
                    </div>
                  </div>
                  <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
                    {data.summary.groupsMissingInAlfresco}
                  </div>
                </div>
              </div>

              {lastReport && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Reconciliación completada: {lastReport.repairedGroups}{" "}
                      grupo(s) reparados, {lastReport.repairedUsers} usuario(s)
                      reparados, {lastReport.repairedMemberships} membresía(s)
                      verificadas, {lastReport.failedCount} error(es).
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-6 shrink-0 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-900 dark:text-emerald-300"
                    onClick={() => setLastReport(null)}
                    aria-label="Cerrar reporte"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              )}

              {data.summary.isInSync && totalIssues === 0 && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-emerald-500/35 bg-emerald-500/5 px-6 py-10 text-center">
                  <div className="flex size-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-5" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold text-foreground">
                    Sincronización al día
                  </h4>
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    Todos los usuarios ({data.summary.keycloakUsers}) y grupos (
                    {data.summary.keycloakGroups}) de Keycloak están alineados
                    con Alfresco sin discrepancias pendientes.
                  </p>
                </div>
              )}

              {data.groupIssues.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
