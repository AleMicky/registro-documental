import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useMiAccesoQuery } from "@/modules/seguridad/hooks/useAcceso";
import { SitioFormDialog } from "@/modules/repositorio/components/SitioFormDialog";
import { SitioVisibilityBadge } from "@/modules/repositorio/components/SitioVisibilityBadge";
import { useAutoridadesQuery } from "@/modules/repositorio/hooks/useAutoridades";
import { useSitioConfigQuery } from "@/modules/repositorio/hooks/useSitioConfig";
import {
  useDeleteSitioMutation,
  useSitioDetalleQuery,
  useUpdateSitioMutation,
} from "@/modules/repositorio/hooks/useSitios";
import { parseSiteTab } from "@/modules/repositorio/components/sitio-config-page/SitioConfigPage.shared";
import { SitioConfigTabs } from "@/modules/repositorio/components/sitio-config-page/SitioConfigTabs";

export function SitioConfigPage() {
  const { siteId = "" } = useParams<{ siteId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [copiedPath, setCopiedPath] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeTab = parseSiteTab(searchParams.get("tab"));
  const handleTabChange = (value: string) => {
    const next = parseSiteTab(value);
    setSearchParams(
      (prev) => {
        const updated = new URLSearchParams(prev);
        if (next === "carpetas") updated.delete("tab");
        else updated.set("tab", next);
        return updated;
      },
      { replace: true },
    );
  };

  const miAccesoQuery = useMiAccesoQuery();
  const canManage = miAccesoQuery.data?.canManageSecurity ?? false;

  const detalleQuery = useSitioDetalleQuery(
    canManage && siteId ? siteId : null,
  );
  const configQuery = useSitioConfigQuery(siteId || null, canManage);
  const autoridadesQuery = useAutoridadesQuery(canManage);
  const updateMutation = useUpdateSitioMutation();
  const deleteMutation = useDeleteSitioMutation();

  const sitio = detalleQuery.data?.site;
  const totalMiembros =
    (detalleQuery.data?.groupMembers.length ?? 0) +
    (detalleQuery.data?.personMembers.length ?? 0);

  const handleCopyPath = async () => {
    const path = `/Sites/${siteId}`;
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(true);
      toast.success("Ruta copiada", path);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      toast.error("No se pudo copiar la ruta");
    }
  };

  return (
    <PageContainer className="min-w-0 space-y-3 sm:space-y-4">
      <nav
        aria-label="Ruta de navegación"
        className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-7 shrink-0 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <Link to="/repositorio">
            <ArrowLeft className="size-3.5" />
            Repositorio
          </Link>
        </Button>
        <span className="shrink-0 text-border">/</span>
        <span className="truncate font-medium text-foreground">
          {sitio?.title ?? siteId}
        </span>
      </nav>

      {detalleQuery.isLoading || miAccesoQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-9 w-full max-w-xl rounded-lg" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : detalleQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />
      ) : !sitio ? (
        <ErrorAlert message="No se encontró el sitio solicitado en Alfresco." />
      ) : (
        <>
          <Card className="gap-0 overflow-hidden border-border/80 py-0">
            <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="size-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
                      {sitio.title}
                    </h1>
                    <SitioVisibilityBadge visibility={sitio.visibility} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyPath()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <span>/Sites/{sitio.id}</span>
                      {copiedPath ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3 opacity-70" />
                      )}
                    </button>
                  </div>
                  {sitio.description && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {sitio.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => {
                    setFormError(null);
                    setEditOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" />
                  Editar sitio
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/8 hover:text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="size-3.5" />
                  Eliminar
                </Button>
              </div>
            </CardContent>
          </Card>

          <SitioConfigTabs
            activeTab={activeTab}
            handleTabChange={handleTabChange}
            totalMiembros={totalMiembros}
            sitio={sitio}
            autoridadesQuery={autoridadesQuery}
            configQuery={configQuery}
          />

          <SitioFormDialog
            open={editOpen}
            sitio={sitio}
            isSubmitting={updateMutation.isPending}
            errorMessage={formError}
            onClose={() => setEditOpen(false)}
            onCreate={() => {}}
            onUpdate={(id, payload) => {
              setFormError(null);
              updateMutation.mutate(
                { siteId: id, payload },
                {
                  onSuccess: (updated) => {
                    setEditOpen(false);
                    toast.success("Sitio actualizado", updated.title);
                  },
                  onError: (err) => setFormError(getApiErrorMessage(err)),
                },
              );
            }}
          />

          <ConfirmDialog
            open={deleteOpen}
            title="Eliminar sitio en Alfresco"
            description={`¿Desea enviar el sitio "${sitio.title}" (${sitio.id}) a la papelera de Alfresco?`}
            confirmLabel="Enviar a papelera"
            isLoading={deleteMutation.isPending}
            onCancel={() => setDeleteOpen(false)}
            onConfirm={() => {
              deleteMutation.mutate(
                { siteId: sitio.id, permanent: false },
                {
                  onSuccess: () => {
                    toast.success("Sitio enviado a la papelera", sitio.title);
                    navigate("/repositorio", { replace: true });
                  },
                  onError: (err) => {
                    setDeleteOpen(false);
                    toast.error(getApiErrorMessage(err));
                  },
                },
              );
            }}
          />
        </>
      )}
    </PageContainer>
  );
}
