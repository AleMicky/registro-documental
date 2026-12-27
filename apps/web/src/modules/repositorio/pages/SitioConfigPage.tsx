import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ConfirmDialog, ErrorAlert, PageContainer } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useMiAccesoQuery } from "@/modules/seguridad/hooks/useAcceso";
import { SitioFormDialog } from "@/modules/repositorio/components/SitioFormDialog";
import { SitioConfigHeader } from "@/modules/repositorio/components/sitio-config-page/SitioConfigHeader";
import { useAutoridadesQuery } from "@/modules/repositorio/hooks/useAutoridades";
import { useSitioConfigQuery } from "@/modules/repositorio/hooks/useSitioConfig";
import {
  useDeleteSitioMutation,
  useSitioDetalleQuery,
  useUpdateSitioMutation,
} from "@/modules/repositorio/hooks/useSitios";
import {
  parseSiteTab,
  type SitioTabValue,
} from "@/modules/repositorio/components/sitio-config-page/SitioConfigPage.shared";
import type { SelectedSiteFolder } from "@/modules/repositorio/components/SitioFolderTree";
import { useUnsavedChangesStore } from "@/store/unsaved-changes.store";
import { SitioConfigTabs } from "@/modules/repositorio/components/sitio-config-page/SitioConfigTabs";

export function SitioConfigPage() {
  const { siteId = "" } = useParams<{ siteId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingTab, setPendingTab] = useState<SitioTabValue | null>(null);

  const [accessFolder, setAccessFolder] = useState<SelectedSiteFolder | null>(
    null,
  );

  const activeTab = parseSiteTab(searchParams.get("tab"));
  const goToTab = (next: SitioTabValue) => {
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

  // Cambiar de pestaña desmonta sus formularios: confirmar antes de perder cambios.
  const handleTabChange = (value: string) => {
    const next = parseSiteTab(value);
    if (next === activeTab) return;
    if (useUnsavedChangesStore.getState().dirtyForms.size > 0) {
      setPendingTab(next);
    } else {
      goToTab(next);
    }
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
      ) : !canManage ? (
        <div className="flex items-start gap-3 rounded-xl border border-border/80 p-4">
          <ShieldAlert className="size-5 shrink-0 text-amber-600" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">Acceso restringido</p>
            <p className="text-xs text-muted-foreground">
              Solo las cuentas administradoras pueden configurar este sitio.
            </p>
          </div>
        </div>
      ) : detalleQuery.isError ? (
        <ErrorAlert message={getApiErrorMessage(detalleQuery.error)} />
      ) : !sitio ? (
        <ErrorAlert message="No se encontró el sitio solicitado en Alfresco." />
      ) : (
        <>
          <SitioConfigHeader
            sitio={sitio}
            totalMiembros={totalMiembros}
            onShowMembers={() => {
              if (activeTab !== "accesos") setAccessFolder(null);
              handleTabChange("accesos");
            }}
            onEdit={() => {
              setFormError(null);
              setEditOpen(true);
            }}
            onDelete={() => setDeleteOpen(true)}
          />

          <SitioConfigTabs
            activeTab={activeTab}
            handleTabChange={handleTabChange}
            totalMiembros={totalMiembros}
            sitio={sitio}
            autoridadesQuery={autoridadesQuery}
            configQuery={configQuery}
            accessFolder={accessFolder}
            onAccessFolderChange={setAccessFolder}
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
            open={pendingTab !== null}
            title="Cambios sin guardar"
            description="Si cambia de pestaña se perderán los cambios que no ha guardado."
            confirmLabel="Descartar y cambiar"
            cancelLabel="Seguir editando"
            onCancel={() => setPendingTab(null)}
            onConfirm={() => {
              if (pendingTab) goToTab(pendingTab);
              setPendingTab(null);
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
