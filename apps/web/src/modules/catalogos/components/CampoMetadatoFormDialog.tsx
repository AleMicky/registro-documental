import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "@/lib/toast";
import { useCamposDocumentoMutations } from "../hooks/useCamposDocumento";
import { useParametrosRepositorioQuery } from "../hooks/useParametrosRepositorio";
import {
  CATALOGO_FUENTE_OPTIONS,
  type CreateCampoDocumentoFormValues,
  TIPOS_CONTROL_OPTIONS,
  createCampoDocumentoSchema,
} from "../schemas/campos-documento.schema";
import type { CampoAmbito } from "../services/campos-documento.service";

interface CampoMetadatoFormDialogProps {
  open: boolean;
  defaultAmbito?: CampoAmbito;
  lockAmbito?: boolean;
  onClose: () => void;
}

export function CampoMetadatoFormDialog({
  open,
  defaultAmbito = "DOCUMENTO",
  lockAmbito = false,
  onClose,
}: CampoMetadatoFormDialogProps) {
  const [optionDraft, setOptionDraft] = useState("");
  const { create } = useCamposDocumentoMutations();
  const paramsQuery = useParametrosRepositorioQuery(true, open);

  const cmmPrefix =
    paramsQuery.data?.find((p) => p.clave === "ALFRESCO_CMM_PREFIX")?.valor ||
    "endedin";

  const form = useForm<CreateCampoDocumentoFormValues>({
    resolver: zodResolver(createCampoDocumentoSchema),
    defaultValues: {
      clave: "",
      etiqueta: "",
      alfrescoPropiedad: "",
      ambito: defaultAmbito,
      tipoControl: "TEXTO",
      catalogoFuente: "",
      opciones: [],
      placeholder: "",
      descripcion: "",
    },
  });

  const tipoControl = useWatch({ control: form.control, name: "tipoControl" });
  const opciones = useWatch({ control: form.control, name: "opciones" });
  const needsOptions =
    tipoControl === "SELECCION" || tipoControl === "SELECCION_MULTIPLE";

  const handleClaveBlur = () => {
    const clave = form.getValues("clave").trim();
    const prop = form.getValues("alfrescoPropiedad").trim();
    if (clave && !prop) {
      form.setValue("alfrescoPropiedad", `${cmmPrefix}:${clave}`, {
        shouldValidate: true,
      });
    }
  };

  const handleAddOption = () => {
    const clean = optionDraft.trim();
    if (!clean) return;
    if (!opciones.includes(clean)) {
      form.setValue("opciones", [...opciones, clean], { shouldValidate: true });
    }
    setOptionDraft("");
  };

  const handleRemoveOption = (opt: string) => {
    form.setValue(
      "opciones",
      opciones.filter((o) => o !== opt),
      { shouldValidate: true },
    );
  };

  const onSubmit = (values: CreateCampoDocumentoFormValues) => {
    create.mutate(
      {
        clave: values.clave,
        etiqueta: values.etiqueta,
        alfrescoPropiedad: values.alfrescoPropiedad,
        ambito: values.ambito,
        tipoControl: values.tipoControl,
        catalogoFuente:
          values.tipoControl === "SELECT_CATALOGO"
            ? values.catalogoFuente || null
            : null,
        opciones: needsOptions ? values.opciones : [],
        placeholder: values.placeholder || null,
        descripcion: values.descripcion || null,
      },
      {
        onSuccess: (created) => {
          if (created.alfrescoSync?.synced) {
            toast.success(
              "Campo creado y sincronizado con Alfresco",
              created.alfrescoSync.message,
            );
          } else {
            toast.success(
              "Campo de metadatos creado",
              created.alfrescoSync?.message ??
                `${values.etiqueta} (${values.alfrescoPropiedad})`,
            );
          }
          form.reset({
            clave: "",
            etiqueta: "",
            alfrescoPropiedad: "",
            ambito: defaultAmbito,
            tipoControl: "TEXTO",
            catalogoFuente: "",
            opciones: [],
            placeholder: "",
            descripcion: "",
          });
          setOptionDraft("");
          onClose();
        },
      },
    );
  };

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
            <FormField
              label="Opciones disponibles"
              required
              error={form.formState.errors.opciones?.message}
            >
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    className="h-8 text-xs"
                    placeholder="Escribe una opción y presiona Agregar"
                    value={optionDraft}
                    onChange={(e) => setOptionDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddOption();
                      }
                    }}
                    disabled={create.isPending}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-8 gap-1 text-xs"
                    onClick={handleAddOption}
                    disabled={create.isPending || !optionDraft.trim()}
                  >
                    <Plus className="size-3.5" />
                    Agregar
                  </Button>
                </div>
                {opciones.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {opciones.map((opt) => (
                      <Badge
                        key={opt}
                        variant="secondary"
                        className="gap-1 py-0.5 pr-1 pl-2 text-[11px]"
                      >
                        <span>{opt}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(opt)}
                          className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                          aria-label={`Quitar ${opt}`}
                        >
                          <X className="size-2.5" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </FormField>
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
