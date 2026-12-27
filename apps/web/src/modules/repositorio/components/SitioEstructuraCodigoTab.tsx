import { FileCode2, Loader2 } from "lucide-react";
import { ConfirmDialog, ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { SitioEsquemaEditorCard } from "@/modules/repositorio/components/SitioEsquemaEditorCard";
import { SitioFormatoDialog } from "@/modules/repositorio/components/sitio-estructura-codigo-tab/SitioFormatoDialog";
import { SitioFormatosBar } from "@/modules/repositorio/components/sitio-estructura-codigo-tab/SitioFormatosBar";
import { type SitioEstructuraCodigoTabProps } from "@/modules/repositorio/components/sitio-estructura-codigo-tab/SitioEstructuraCodigoTab.shared";
import { useSitioEstructuraCodigoTabModel } from "@/modules/repositorio/hooks/sitio-estructura-codigo-tab/useSitioEstructuraCodigoTabModel";

export function SitioEstructuraCodigoTab({
  siteId,
  siteTitle,
  detalle,
}: SitioEstructuraCodigoTabProps) {
  const m0 = useSitioEstructuraCodigoTabModel({ siteId, siteTitle, detalle });
  const {
    esquemasQuery,
    deleteMutation,
    upsertSitioMutation,
    selectedId,
    setSelectedId,
    createOpen,
    setCreateOpen,
    deleting,
    setDeleting,
    actionError,
    setActionError,
    esquemas,
    selectedEsquema,
    createForm,
    handleAssignToSite,
    handleCreateOwn,
    esquemaCompartido,
    formatoMutation,
    onCreateSubmit,
    openCreate,
    openEdit,
    editing,
    isSaving,
  } = m0;

  if (esquemasQuery.isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }
  if (esquemasQuery.isError) {
    return <ErrorAlert message={getApiErrorMessage(esquemasQuery.error)} />;
  }

  return (
    <div className="min-w-0 space-y-3">
      {actionError && <ErrorAlert message={actionError} />}

      <div className="min-w-0 space-y-3">
        <SitioFormatosBar
          esquemas={esquemas}
          seleccionado={selectedEsquema?.id}
          activo={detalle.esquemaEfectivoId}
          asignando={upsertSitioMutation.isPending}
          onSelect={setSelectedId}
          onUsar={handleAssignToSite}
          onEliminar={setDeleting}
          onNuevo={openCreate}
          onEditar={openEdit}
        />

        <div className="min-w-0">
          {esquemaCompartido && esquemas.length === 0 ? (
            <Card className="border-border/80 py-0">
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <FileCode2 className="size-6 text-muted-foreground" />
                <p className="max-w-md text-xs text-muted-foreground">
                  {siteTitle} usa el formato compartido "
                  {esquemaCompartido.nombre}". Crea una copia propia para
                  cambiarlo sin afectar a otros sitios; la numeración continúa
                  donde está.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={formatoMutation.isPending}
                  onClick={handleCreateOwn}
                >
                  {formatoMutation.isPending && (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  )}
                  Crear formato de este sitio
                </Button>
              </CardContent>
            </Card>
          ) : selectedEsquema ? (
            <SitioEsquemaEditorCard
              // Editar desde la ventana (también el prefijo) recarga el editor.
              key={JSON.stringify(selectedEsquema)}
              siteId={siteId}
              esquema={selectedEsquema}
            />
          ) : (
            <Card className="border-border/80 py-0">
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <FileCode2 className="size-6 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  Crea un formato de código para este sitio.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <SitioFormatoDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        siteTitle={siteTitle}
        editando={Boolean(editing)}
        form={createForm}
        error={actionError}
        isSaving={isSaving}
        onSubmit={onCreateSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar estructura de código"
        description={
          deleting
            ? `¿Desea eliminar la estructura "${deleting.nombre}" (${deleting.codigo})?`
            : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Estructura eliminada", deleting.nombre);
              if (selectedId === deleting.id) setSelectedId(null);
              setDeleting(null);
            },
            onError: (err) => {
              setActionError(getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
