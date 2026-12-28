import { FileSearch, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorAlert, PageContainer, PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { useMiAccesoQuery } from "@/modules/seguridad/hooks/useAcceso";
import { DashboardKpis } from "../components/dashboard-page/DashboardKpis";
import { DashboardQuickLinks } from "../components/dashboard-page/DashboardQuickLinks";
import { DistributionCard } from "../components/dashboard-page/DistributionCard";
import { RecentAuditCard } from "../components/dashboard-page/RecentAuditCard";
import { RecentDocumentsCard } from "../components/dashboard-page/RecentDocumentsCard";
import { RetentionAlertsCard } from "../components/dashboard-page/RetentionAlertsCard";
import { useDashboardResumenQuery } from "../hooks/useDashboard";

export function DashboardPage() {
  const canManageSecurity = useMiAccesoQuery().data?.canManageSecurity ?? false;
  const resumenQuery = useDashboardResumenQuery();
  const resumen = resumenQuery.data;

  return (
    <PageContainer>
      <PageHeader
        title="Panel principal"
        description="Resumen operativo del repositorio documental y accesos rápidos."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void resumenQuery.refetch()}
              disabled={resumenQuery.isFetching}
            >
              <RefreshCw
                className={`mr-2 size-4 ${resumenQuery.isFetching ? "animate-spin" : ""}`}
              />
              Actualizar
            </Button>
            <Button size="sm" asChild>
              <Link to="/buscar">
                <FileSearch className="mr-2 size-4" />
                Búsqueda global
              </Link>
            </Button>
          </>
        }
      />

      {resumenQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(resumenQuery.error)} />
      )}

      <DashboardKpis resumen={resumen} isLoading={resumenQuery.isLoading} />

      {canManageSecurity && <RetentionAlertsCard />}

      <DashboardQuickLinks canManageSecurity={canManageSecurity} />

      {resumenQuery.isLoading && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      )}

      {resumen && (
        <div className="grid gap-4 lg:grid-cols-2">
          <RecentDocumentsCard documentos={resumen.recentDocumentos} />
          <div className="min-w-0 space-y-4">
            <DistributionCard resumen={resumen} />
            {canManageSecurity && resumen.recentAuditoria.length > 0 && (
              <RecentAuditCard logs={resumen.recentAuditoria} />
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
