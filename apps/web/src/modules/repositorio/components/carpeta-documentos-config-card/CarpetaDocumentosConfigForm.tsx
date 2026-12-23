import { Info, Loader2, Save, Trash2 } from "lucide-react";
import { Controller } from "react-hook-form";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { CarpetaCamposMatrixTable } from "@/modules/repositorio/components/CarpetaCamposMatrixTable";
import { type CarpetaDocumentosConfigFormProps } from "@/modules/repositorio/components/carpeta-documentos-config-card/CarpetaDocumentosConfigCard.shared";
import { useCarpetaDocumentosConfigFormModel } from "@/modules/repositorio/hooks/carpeta-documentos-config-form/useCarpetaDocumentosConfigFormModel";

export function CarpetaDocumentosConfigForm({
  nodeId,
  folderName,
  campos,
  config,
  effectiveConfig,
}: CarpetaDocumentosConfigFormProps) {
  const m0 = useCarpetaDocumentosConfigFormModel({
    nodeId,
    folderName,
    campos,
    config,
    effectiveConfig,
  });
  const {
    submitError,
    confirmResetOpen,
    setConfirmResetOpen,
    deleteCampoTarget,
    setDeleteCampoTarget,
    upsertMutation,
    deleteMutation,
    removeCampoMutation,
    esquemasQuery,
    isInheritedOnly,
    form,
    camposVisibles,
    camposObligatorios,
    valoresPorDefecto,
    heredar,
    handleToggleVisible,
    handleToggleRequired,
    handleChangeDefault,
    onSubmit,
    handleConfirmDelete,
  } = m0;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {submitError && <ErrorAlert message={submitError} />}

      {isInheritedOnly && (
        <div className="flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/8 px-3 py-2 text-xs text-sky-800 dark:text-sky-300">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Mostrando la configuración heredada de{" "}
            <strong>{effectiveConfig?.inheritedFromName}</strong>. Al guardar,
            crearás una regla propia para esta carpeta.
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
        <div className="space-y-0.5">
          <Label
            htmlFor="meta-heredar-subcarpetas"
            className="cursor-pointer text-xs font-semibold"
          >
            Heredar configuración a subcarpetas
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Las subcarpetas sin configuración propia usarán estos valores.
          </p>
        </div>
        <Switch
          id="meta-heredar-subcarpetas"
          checked={heredar}
          onCheckedChange={(checked) =>
            form.setValue("heredarASubcarpetas", checked)
          }
          disabled={upsertMutation.isPending}
        />
      </div>

      <FormField
        label="Esquema de codificación automática para esta carpeta"
        hint="Se heredará a subcarpetas si la herencia está activa. Si no eliges uno, aplica el esquema predeterminado global."
      >
        <Controller
          control={form.control}
          name="esquemaCodificacionId"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={upsertMutation.isPending}
            >
              <SelectTrigger className="h-8.5 text-xs">
                <SelectValue placeholder="Usar esquema predeterminado global" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__default__">
                  Usar esquema predeterminado global
                </SelectItem>
                {(esquemasQuery.data ?? []).map((esq) => (
                  <SelectItem key={esq.id} value={esq.id}>
                    {esq.nombre}
                    {esq.correlativoPorCarpeta
                      ? " · Correlativo por carpeta"
                      : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <CarpetaCamposMatrixTable
        campos={campos}
        camposVisibles={camposVisibles}
        camposObligatorios={camposObligatorios}
        valoresPorDefecto={valoresPorDefecto}
        disabled={upsertMutation.isPending}
        onToggleVisible={handleToggleVisible}
        onToggleRequired={handleToggleRequired}
        onChangeDefault={handleChangeDefault}
        onDeleteCampo={setDeleteCampoTarget}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {config ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/8 hover:text-destructive"
            onClick={() => setConfirmResetOpen(true)}
            disabled={deleteMutation.isPending || upsertMutation.isPending}
          >
            <Trash2 className="size-3.5" />
            Quitar regla propia
          </Button>
        ) : (
          <span />
        )}

        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={upsertMutation.isPending}
        >
          {upsertMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          Guardar configuración
        </Button>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="¿Quitar configuración propia?"
        description={`Se eliminarán las reglas de metadatos propias de "${folderName}". Si una carpeta superior tiene herencia activa, se heredará automáticamente.`}
        confirmLabel="Quitar configuración"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteCampoTarget)}
        title="¿Eliminar campo dinámico?"
        description={`Se quitará el campo "${deleteCampoTarget?.etiqueta ?? ""}" (${deleteCampoTarget?.alfrescoPropiedad ?? ""}) del catálogo y de los formularios.`}
        confirmLabel="Eliminar campo"
        variant="destructive"
        isLoading={removeCampoMutation.isPending}
        onCancel={() => setDeleteCampoTarget(null)}
        onConfirm={() => {
          if (!deleteCampoTarget) return;
          removeCampoMutation.mutate(deleteCampoTarget.id, {
            onSuccess: () => {
              toast.success(
                "Campo eliminado",
                `Se quitó "${deleteCampoTarget.etiqueta}".`,
              );
              setDeleteCampoTarget(null);
            },
            onError: (err) => {
              toast.error("No se pudo eliminar", getApiErrorMessage(err));
              setDeleteCampoTarget(null);
            },
          });
        }}
      />
    </form>
  );
}
