import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="h-8 text-xs">Grupo Keycloak</TableHead>
                        <TableHead className="h-8 text-xs">ID Alfresco</TableHead>
                        <TableHead className="h-8 text-xs">Diagnóstico</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.groupIssues.map((g) => (
                        <TableRow key={g.keycloakGroupId}>
                          <TableCell className="py-2 text-xs font-medium">
                            {g.path}
                          </TableCell>
                          <TableCell className="py-2 font-mono text-xs text-muted-foreground">
                            {g.alfrescoGroupId}
                          </TableCell>
                          <TableCell className="py-2">
                            <Badge variant="destructive" className="text-[10px]">
                              No existe en Alfresco
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {data.userIssues.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Usuarios con discrepancias ({data.userIssues.length})
                  </h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="h-8 text-xs">Usuario</TableHead>
                        <TableHead className="h-8 text-xs">Keycloak</TableHead>
                        <TableHead className="h-8 text-xs">Alfresco</TableHead>
                        <TableHead className="h-8 text-xs">Diagnóstico</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.userIssues.map((u) => (
                        <TableRow key={u.keycloakUserId}>
                          <TableCell className="py-2 text-xs">
                            <div className="font-medium">{u.fullName}</div>
                            <div className="text-muted-foreground">@{u.username}</div>
                          </TableCell>
                          <TableCell className="py-2">
                            <Badge variant={u.keycloakEnabled ? "secondary" : "outline"}>
                              {u.keycloakEnabled ? "Activo" : "Inactivo"}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-2">
                            {u.alfrescoEnabled === null ? (
                              <span className="text-xs text-muted-foreground">
                                No existe
                              </span>
                            ) : (
                              <Badge
                                variant={u.alfrescoEnabled ? "secondary" : "outline"}
                              >
                                {u.alfrescoEnabled ? "Activo" : "Inactivo"}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="py-2">
                            <Badge variant="destructive" className="text-[10px]">
                              {u.issueType === "missing_in_alfresco"
                                ? "Faltante en Alfresco"
                                : "Estado distinto"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
