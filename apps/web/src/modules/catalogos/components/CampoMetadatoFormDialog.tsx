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
import { CampoDatosTecnicos } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoDatosTecnicos";
import { CampoSeccionField } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoSeccionField";
import { CAMPO_GRUPOS } from "@/modules/catalogos/components/campo-metadato-form-dialog/campoDatosBase";
import { type CampoMetadatoFormDialogProps } from "@/modules/catalogos/components/campo-metadato-form-dialog/CampoMetadatoFormDialogProps";
import { useCampoMetadatoFormDialogModel } from "@/modules/catalogos/hooks/campo-metadato-form-dialog/useCampoMetadatoFormDialogModel";

export function CampoMetadatoFormDialog({
  open,
  campo,
  defaultAmbito = "DOCUMENTO",
  lockAmbito = false,
  siteId,
  onCreated,
  onClose,
}: CampoMetadatoFormDialogProps) {
  const m0 = useCampoMetadatoFormDialogModel({
    open,
    campo,
    defaultAmbito,
    lockAmbito,
    siteId,
    onCreated,
    onClose,
  });
  const {
    mutation,
    cmmPrefix,
    form,
    tipoControl,
    handleEtiquetaChange,
    fillTechnical,
    onSubmit,
  } = m0;
  const isEdit = Boolean(campo);
  // Las secciones propias son de un sitio; los campos generales usan las fijas.
  const sitio = campo?.siteId ?? siteId;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !mutation.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Editar campo de metadatos" : "Nuevo campo de metadatos"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Los cambios se aplican en todos los sitios y carpetas que usan este campo. El tipo de dato no se puede cambiar."
              : siteId
                ? "El campo será solo de este sitio. Escribe el nombre y elige el tipo de dato."
                : "Escribe el nombre y elige qué tipo de dato guarda. Lo demás se completa solo."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-3"
          noValidate
        >
          {mutation.isError && (
            <ErrorAlert message={getApiErrorMessage(mutation.error)} />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Nombre del campo"
              htmlFor="dlg-campo-etiqueta"
              required
              error={form.formState.errors.etiqueta?.message}
            >
              <Input
                id="dlg-campo-etiqueta"
                className="h-8.5 text-xs"
                placeholder="Ej. Prioridad"
                disabled={mutation.isPending}
                {...form.register("etiqueta", {
                  onChange: (e) => handleEtiquetaChange(e.target.value),
                })}
              />
            </FormField>

            <FormField label="Tipo de dato" required>
              <Controller
                control={form.control}
                name="tipoControl"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={mutation.isPending || isEdit}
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

            {!isEdit && !lockAmbito && (
              <FormField label="Se usa en">
                <Controller
                  control={form.control}
                  name="ambito"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={mutation.isPending}
                    >
                      <SelectTrigger className="h-8.5 w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DOCUMENTO">Documentos</SelectItem>
                        <SelectItem value="CARPETA">Carpetas</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            )}

            {sitio && (
              <Controller
                control={form.control}
                name="grupo"
                render={({ field }) => (
                  <CampoSeccionField
                    // Al reabrir el diálogo vuelve al selector.
                    key={String(open)}
                    siteId={sitio}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={mutation.isPending}
                  />
                )}
              />
            )}

            {!sitio && !isEdit && (
              <FormField
                label="Sección"
                hint="Encabezado bajo el que se lista el campo al configurar una carpeta. No tiene relación con los grupos de usuarios."
              >
                <Controller
                  control={form.control}
                  name="grupo"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={mutation.isPending}
                    >
                      <SelectTrigger className="h-8.5 w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CAMPO_GRUPOS.map((grupo) => (
                          <SelectItem key={grupo.value} value={grupo.value}>
                            {grupo.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            )}

            <FormField
              label="Texto de ayuda (opcional)"
              htmlFor="dlg-campo-placeholder"
              error={form.formState.errors.placeholder?.message}
            >
              <Input
                id="dlg-campo-placeholder"
                className="h-8.5 text-xs"
                placeholder="Texto guía dentro del campo"
                disabled={mutation.isPending}
                {...form.register("placeholder")}
              />
            </FormField>
          </div>

          <CampoDatosTecnicos
            form={form}
            cmmPrefix={cmmPrefix}
            isEdit={isEdit}
            disabled={mutation.isPending}
            onClaveChange={fillTechnical}
          />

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
                    disabled={mutation.isPending}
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

          {tipoControl.startsWith("SELECCION") && (
            <p className="text-[11px] text-muted-foreground">
              Las opciones se administran con el botón Valores de la tabla de
              campos, después de crear el campo.
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              className="gap-1.5"
              disabled={mutation.isPending}
            >
              {mutation.isPending && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              {isEdit ? "Guardar cambios" : "Crear campo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
