import { FileCode2, Loader2 } from "lucide-react";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { SitioEsquemaEditorCard } from "@/modules/repositorio/components/SitioEsquemaEditorCard";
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
    createMutation,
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
          onNuevo={() => {
            createForm.reset();
            setCreateOpen(true);
          }}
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
              key={selectedEsquema.id}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Nueva estructura de código para {siteTitle}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Se creará vinculada a este sitio y se asignará como su estructura
              activa.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onCreateSubmit} className="space-y-3">
            <FormField
              label="Código único"
              required
              error={createForm.formState.errors.codigo?.message}
            >
              <Input
                {...createForm.register("codigo")}
                className="h-9 font-mono text-xs uppercase"
              />
            </FormField>
            <FormField
              label="Nombre descriptivo"
              required
              error={createForm.formState.errors.nombre?.message}
            >
              <Input
                {...createForm.register("nombre")}
                className="h-9 text-xs"
              />
            </FormField>
            <FormField
              label="Prefijo fijo inicial"
              error={createForm.formState.errors.prefijoInicial?.message}
            >
              <Input
                {...createForm.register("prefijoInicial")}
                placeholder="Ej. EC, GG, PRY"
                className="h-9 font-mono text-xs uppercase"
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                Crear y activar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
