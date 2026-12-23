import { Loader2 } from "lucide-react";
import { Controller } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiErrorMessage } from "@/lib/api";
import {
  CATALOGO_FUENTE_OPTIONS,
  TIPOS_CONTROL_OPTIONS,
} from "@/modules/catalogos/schemas/campos-documento.schema";
import { type CampoMetadatoFormDialogProps } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogProps";
import { useCampoMetadatoFormDialogModel } from "@/modules/catalogos/hooks/campo-metadato-form-dialog/useCampoMetadatoFormDialogModel";
import { CampoMetadatoFormDialogSection } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogSection";

export function CampoMetadatoFormDialog({
  open,
  defaultAmbito = "DOCUMENTO",
  lockAmbito = false,
  onClose,
}: CampoMetadatoFormDialogProps) {
  const m0 = useCampoMetadatoFormDialogModel({
    open,
    defaultAmbito,
    lockAmbito,
    onClose,
  });
  const {
    optionDraft,
    setOptionDraft,
    create,
    cmmPrefix,
    form,
    tipoControl,
    opciones,
    needsOptions,
    handleClaveBlur,
    handleAddOption,
    handleRemoveOption,
    onSubmit,
  } = m0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !create.isPending) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo campo de metadatos</DialogTitle>
          <DialogDescription>
            Crea un campo dinámico y regístralo automáticamente en el Custom
            Model de Alfresco ({cmmPrefix}:*).
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-3"
          noValidate
        >
          {create.isError && (
            <ErrorAlert message={getApiErrorMessage(create.error)} />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Clave técnica"
              htmlFor="dlg-campo-clave"
              required
              error={form.formState.errors.clave?.message}
            >
              <Input
                id="dlg-campo-clave"
                className="h-8.5 font-mono text-xs"
                placeholder="Ej. prioridadDocumento"
                disabled={create.isPending}
                {...form.register("clave", { onBlur: handleClaveBlur })}
              />
            </FormField>

            <FormField
              label="Etiqueta visible"
              htmlFor="dlg-campo-etiqueta"
              required
              error={form.formState.errors.etiqueta?.message}
            >
              <Input
                id="dlg-campo-etiqueta"
                className="h-8.5 text-xs"
                placeholder="Ej. Prioridad"
                disabled={create.isPending}
                {...form.register("etiqueta")}
              />
            </FormField>

            <FormField
              label="Propiedad en Alfresco"
              htmlFor="dlg-campo-alfresco"
              required
              error={form.formState.errors.alfrescoPropiedad?.message}
            >
              <Input
                id="dlg-campo-alfresco"
                className="h-8.5 font-mono text-xs"
                placeholder={`${cmmPrefix}:prioridadDocumento`}
                disabled={create.isPending}
                {...form.register("alfrescoPropiedad")}
              />
            </FormField>

            <FormField label="Ámbito">
              <Controller
                control={form.control}
                name="ambito"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={create.isPending || lockAmbito}
                  >
                    <SelectTrigger className="h-8.5 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DOCUMENTO">Documento</SelectItem>
                      <SelectItem value="CARPETA">Carpeta</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField label="Tipo de control en formulario" required>
              <Controller
                control={form.control}
                name="tipoControl"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={create.isPending}
                  >
                    <SelectTrigger className="h-8.5 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS_CONTROL_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label="Placeholder (opcional)"
              htmlFor="dlg-campo-placeholder"
              error={form.formState.errors.placeholder?.message}
            >
              <Input
                id="dlg-campo-placeholder"
                className="h-8.5 text-xs"
                placeholder="Texto guía dentro del campo"
                disabled={create.isPending}
                {...form.register("placeholder")}
              />
            </FormField>
          </div>

          {tipoControl === "SELECT_CATALOGO" && (
            <FormField
              label="Catálogo del sistema"
              required
              error={form.formState.errors.catalogoFuente?.message}
            >
              <Controller
                control={form.control}
                name="catalogoFuente"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={create.isPending}
                  >
                    <SelectTrigger className="h-8.5 text-xs">
                      <SelectValue placeholder="Selecciona un catálogo" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATALOGO_FUENTE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          )}

          {needsOptions && (
            <CampoMetadatoFormDialogSection
              form={form}
              optionDraft={optionDraft}
              setOptionDraft={setOptionDraft}
              handleAddOption={handleAddOption}
              create={create}
              opciones={opciones}
              handleRemoveOption={handleRemoveOption}
            />
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={create.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              className="gap-1.5"
              disabled={create.isPending}
            >
              {create.isPending && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              Crear y sincronizar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
