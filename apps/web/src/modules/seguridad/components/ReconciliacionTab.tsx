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
import { DataTable, ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useReconciliacionTabModel } from "@/modules/seguridad/hooks/reconciliacion-tab/useReconciliacionTabModel";

export function ReconciliacionTab() {
  const m0 = useReconciliacionTabModel();
  const {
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
  } = m0;

  return (
    <div className="space-y-3">
      {actionError && <ErrorAlert message={actionError} />}
      {query.isError && (
        <ErrorAlert message={getApiErrorMessage(query.error)} />
      )}

      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="border-b border-border/70 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">
                Reconciliación Keycloak ↔ Alfresco
              </CardTitle>
              <CardDescription className="text-xs">
                Detecta y repara usuarios, estados y grupos desfasados entre
                Keycloak y Alfresco.
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => void query.refetch()}
                disabled={query.isFetching || repairMutation.isPending}
              >
                <RefreshCw
                  className={cn(
                    "mr-1.5 size-3.5",
                    query.isFetching && "animate-spin",
                  )}
                />
                Diagnosticar
              </Button>
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={handleRepair}
                disabled={
                  query.isLoading ||
                  repairMutation.isPending ||
                  totalIssues === 0
                }
              >
                {repairMutation.isPending ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Wrench className="mr-1.5 size-3.5" />
                )}
                Reparar ({totalIssues})
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-3.5">
          {query.isLoading ? (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5 rounded-lg border p-3">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-6 w-14" />
                </div>
              ))}
            </div>
          ) : data ? (
            <>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2.5",
                    data.summary.isInSync
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : "border-amber-500/35 bg-amber-500/5",
                  )}
                >
                  <div>
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Estado general
                    </div>
                    <div className="text-sm font-semibold">
                      {data.summary.isInSync
                        ? "Sincronizado"
                        : `${totalIssues} diferencia(s)`}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md",
                      data.summary.isInSync
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                    )}
                  >
                    {data.summary.isInSync ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <AlertTriangle className="size-3.5" />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                  <div>
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Usuarios faltantes
                    </div>
                    <div className="text-lg font-bold leading-tight tabular-nums">
                      {data.summary.usersMissingInAlfresco}
                    </div>
                  </div>
                  <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <UserX className="size-3.5" />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                  <div>
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Estados desfasados
                    </div>
                    <div className="text-lg font-bold leading-tight tabular-nums">
                      {data.summary.usersStatusMismatch}
                    </div>
                  </div>
                  <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <ArrowLeftRight className="size-3.5" />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                  <div>
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Grupos faltantes
                    </div>
                    <div className="text-lg font-bold leading-tight tabular-nums">
                      {data.summary.groupsMissingInAlfresco}
                    </div>
                  </div>
                  <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <FolderX className="size-3.5" />
                  </div>
                </div>
              </div>

              {lastReport && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Reconciliación completada: {lastReport.repairedGroups}{" "}
                      grupo(s), {lastReport.repairedUsers} usuario(s),{" "}
                      {lastReport.repairedMemberships} membresía(s) verificadas,{" "}
                      {lastReport.failedCount} error(es).
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-5 shrink-0 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-900 dark:text-emerald-300"
                    onClick={() => setLastReport(null)}
                    aria-label="Cerrar reporte"
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              )}

              {data.summary.isInSync && totalIssues === 0 && (
                <div className="flex items-center gap-3 rounded-lg border border-dashed border-emerald-500/35 bg-emerald-500/5 px-4 py-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-foreground">
                      Sincronización al día
                    </p>
                    <p className="text-muted-foreground">
                      {data.summary.keycloakUsers} usuario(s) y{" "}
                      {data.summary.keycloakGroups} grupo(s) alineados entre
                      Keycloak y Alfresco.
                    </p>
                  </div>
                </div>
              )}

              {data.membershipIssues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Miembros de grupos ({data.membershipIssues.length})
                  </h4>
                  <DataTable
                    columns={membershipColumns}
                    data={data.membershipIssues}
                    getRowId={(m) => `${m.alfrescoGroupId}/${m.username}`}
                    showColumnToggle={false}
                    tableClassName="[&_th]:h-8 [&_td]:py-1.5"
                    searchable={data.membershipIssues.length > 5}
                    searchPlaceholder="Filtrar miembros..."
                  />
                </div>
              )}

              {data.groupIssues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Grupos pendientes de sincronizar ({data.groupIssues.length})
                  </h4>
                  <DataTable
                    columns={groupColumns}
                    data={data.groupIssues}
                    getRowId={(g) => g.keycloakGroupId}
                    showColumnToggle={false}
                    tableClassName="[&_th]:h-8 [&_td]:py-1.5"
                    searchable={data.groupIssues.length > 5}
                    searchPlaceholder="Filtrar grupos..."
                  />
                </div>
              )}

              {data.userIssues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Usuarios con discrepancias ({data.userIssues.length})
                  </h4>
                  <DataTable
                    columns={userColumns}
                    data={data.userIssues}
                    getRowId={(u) => u.keycloakUserId}
                    showColumnToggle={false}
                    tableClassName="[&_th]:h-8 [&_td]:py-1.5"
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
