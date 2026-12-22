import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorAlert } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  useAlfrescoAuditAppsQuery,
  useAlfrescoAuditEntriesQuery,
  useUpdateAlfrescoAuditAppMutation,
} from "../hooks/useAuditoriaAlfresco";

export function AuditoriaAlfrescoPanel() {
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const appsQuery = useAlfrescoAuditAppsQuery();
  const updateAppMutation = useUpdateAlfrescoAuditAppMutation();
  const entriesQuery = useAlfrescoAuditEntriesQuery(selectedAppId, 0, 25);

  const handleToggle = async (appId: string, next: boolean) => {
    try {
      await updateAppMutation.mutateAsync({ appId, isEnabled: next });
      toast.success(
        `Auditoría "${appId}" ${next ? "habilitada" : "deshabilitada"}.`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const apps = appsQuery.data ?? [];
  const entries = entriesQuery.data?.items ?? [];

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-0.5 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
          <ShieldCheck className="size-4 text-primary" />
          Auditoría Nativa de Alfresco (/audit-applications)
        </CardTitle>
        <CardDescription className="text-xs">
          Habilita aplicaciones de auditoría y consulta los últimos eventos registrados por Alfresco.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-4 sm:p-5">
        {appsQuery.isLoading ? (
          <Skeleton className="h-20 w-full rounded-lg" />
        ) : appsQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(appsQuery.error)} />
        ) : apps.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck />}
            title="Sin aplicaciones de auditoría"
            description="Alfresco no reportó aplicaciones de auditoría configuradas."
          />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {apps.map((app) => (
              <div
                key={app.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                  selectedAppId === app.id
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/80"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedAppId(app.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-mono font-semibold">{app.id}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {app.name ?? "Ver eventos"}
                  </p>
                </button>
                <Switch
                  checked={app.isEnabled}
                  disabled={updateAppMutation.isPending}
                  onCheckedChange={(checked) => void handleToggle(app.id, checked)}
                />
              </div>
            ))}
          </div>
        )}

        {selectedAppId && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold">
                Últimos eventos de{" "}
                <span className="font-mono">{selectedAppId}</span>
              </p>
              <Badge variant="outline" className="text-[10px]">
                {entries.length} mostrados
              </Badge>
            </div>
            {entriesQuery.isLoading ? (
              <Skeleton className="h-24 w-full rounded-lg" />
            ) : entriesQuery.isError ? (
              <ErrorAlert message={getApiErrorMessage(entriesQuery.error)} />
            ) : entries.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sin entradas de auditoría registradas para esta aplicación.
              </p>
            ) : (
              <div className="divide-y divide-border/70 rounded-lg border border-border/80">
                {entries.map((entry) => (
                  <div key={entry.id} className="space-y-1 px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">
                        {entry.createdByUser?.displayName ?? "Sistema"}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        #{entry.id} ·{" "}
                        {entry.createdAt ? formatDateTime(entry.createdAt) : "—"}
                      </span>
                    </div>
                    {entry.values && (
                      <pre className="overflow-x-auto rounded bg-muted/40 p-1.5 font-mono text-[10px] text-muted-foreground">
                        {JSON.stringify(entry.values)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
