import { zodResolver } from "@hookform/resolvers/zod";
import { FolderOpen, Loader2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/common";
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
import {
  sugerirCodigoDocumental,
  useAreasQuery,
  useMetadatosCamposQuery,
  usePreviewCorrelativoQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_CONFIDENCIALIDAD_LABELS,
  DOCUMENTO_CONFIDENCIALIDADES,
  TIPOS_DOCUMENTALES,
  type UploadDocumentoFormValues,
  uploadDocumentoSchema,
} from "../schemas/documento.schema";
import type {
  CreateDocumentoPayload,
  DocumentoConfidencialidad,
  SelectedSpaceFolder,
} from "../types/documento.types";
import { validateDynamicMetadatos } from "../utils/metadatos.utils";
import { DynamicMetadatosFields } from "./DynamicMetadatosFields";

interface UploadDocumentoDialogProps {
  open: boolean;
  defaultExpedienteId?: string;
  targetFolder?: SelectedSpaceFolder | null;
  expedientes: Expediente[];
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateDocumentoPayload) => void;
}

export function UploadDocumentoDialog({
  open,
  defaultExpedienteId,
  targetFolder,
  expedientes,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: UploadDocumentoDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSuggestingCode, setIsSuggestingCode] = useState(false);
  const [metaValues, setMetaValues] = useState<Record<string, unknown>>({});
  const [metaErrors, setMetaErrors] = useState<Record<string, string>>({});

  const areasQuery = useAreasQuery(true, open);
  const tiposQuery = useTiposDocumentalesQuery(true, open);
  const catalogAreas = areasQuery.data ?? [];
  const catalogTipos = tiposQuery.data ?? [];

  const form = useForm<UploadDocumentoFormValues>({
    resolver: zodResolver(uploadDocumentoSchema),
    defaultValues: {
      titulo: "",
      codigo: "",
      tipoDocumental: "NONE",
      area: "",
      confidencialidad: "INTERNA",
      expedienteId: defaultExpedienteId || "NONE",
      descripcion: "",
    },
  });

  const selectedTipo = useWatch({
    control: form.control,
    name: "tipoDocumental",
  });
  const selectedArea = useWatch({
    control: form.control,
    name: "area",
  });

  const metadatosQuery = useMetadatosCamposQuery(
    {
      tipoDocumentalCodigo:
        selectedTipo && selectedTipo !== "NONE" ? selectedTipo : undefined,
      soloActivos: true,
      incluirGlobales: true,
    },
    open,
  );
  const metadatosCampos = metadatosQuery.data ?? [];

  const correlativoPreviewQuery = usePreviewCorrelativoQuery(
    {
      entidad: "DOCUMENTO",
      tipoDocumental:
        selectedTipo && selectedTipo !== "NONE" ? selectedTipo : undefined,
      area: selectedArea?.trim() || undefined,
    },
    open,
  );
  const correlativoPreview = correlativoPreviewQuery.data;
  const manualCodigoBlocked = Boolean(
    correlativoPreview?.hasSerie && !correlativoPreview.permitirManual,
  );

  const handleSuggestCode = async () => {
    if (!selectedTipo || selectedTipo === "NONE") return;
    setIsSuggestingCode(true);
    try {
      const res = await sugerirCodigoDocumental(selectedTipo);
      form.setValue("codigo", res.codigoSugerido);
    } finally {
      setIsSuggestingCode(false);
    }
  };

  useEffect(() => {
    if (open) {
      form.reset({
        titulo: "",
        codigo: "",
        tipoDocumental: "NONE",
        area: "",
        confidencialidad: "INTERNA",
        expedienteId: targetFolder ? "NONE" : defaultExpedienteId || "NONE",
        descripcion: "",
      });
    }
  }, [open, defaultExpedienteId, targetFolder, form]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedFile(null);
      setFileError(null);
      setMetaValues({});
      setMetaErrors({});
    }
    onOpenChange(nextOpen);
  };

  const handleFormSubmit = (values: UploadDocumentoFormValues) => {
    if (!selectedFile) {
      setFileError("Seleccione un archivo para subir.");
      return;
    }

    const metaValidation = validateDynamicMetadatos(
      metadatosCampos,
      metaValues,
    );
    if (!metaValidation.valid) {
      setMetaErrors(metaValidation.errors);
      return;
    }

    setFileError(null);
    setMetaErrors({});
    const expedienteId =
      !targetFolder && values.expedienteId && values.expedienteId !== "NONE"
        ? values.expedienteId
        : undefined;

    onSubmit({
      file: selectedFile,
      titulo: values.titulo,
      codigo: manualCodigoBlocked ? undefined : values.codigo || undefined,
      tipoDocumental:
        values.tipoDocumental && values.tipoDocumental !== "NONE"
          ? values.tipoDocumental
          : undefined,
      area: values.area?.trim() || undefined,
      confidencialidad:
        values.confidencialidad && values.confidencialidad !== "NONE"
          ? (values.confidencialidad as DocumentoConfidencialidad)
          : undefined,
      expedienteId,
      parentFolderId: targetFolder?.folderId,
      descripcion: values.descripcion || undefined,
      metadatos: metaValidation.normalized,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Subir documento</DialogTitle>
          <DialogDescription>
            El archivo se almacenará en Alfresco y su ficha documental se
            registrará en PostgreSQL.
          </DialogDescription>
        </DialogHeader>

        {targetFolder && (
          <div className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2 text-xs">
            <FolderOpen className="size-4 shrink-0 text-amber-500" />
            <div className="min-w-0">
              <span className="font-medium text-foreground">
                Carpeta destino:{" "}
              </span>
              <span className="truncate font-mono text-muted-foreground">
                {targetFolder.displayPath}
              </span>
            </div>
          </div>
        )}

        <form
          onSubmit={form.handleSubmit(handleFormSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Archivo"
            htmlFor="doc-file"
            required
            error={fileError ?? undefined}
          >
            <Input
              id="doc-file"
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFile(file);
                setFileError(null);
                if (file && !form.getValues("titulo").trim()) {
                  form.setValue("titulo", file.name.replace(/\.[^.]+$/, ""));
                }
              }}
            />
          </FormField>

          <FormField
            label="Título"
            htmlFor="doc-titulo"
            required
            error={form.formState.errors.titulo?.message}
          >
            <Input
              id="doc-titulo"
              placeholder="Resolución Administrativa N° 045/2026"
              {...form.register("titulo")}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Área" htmlFor="doc-area">
              {catalogAreas.length > 0 ? (
                <Controller
                  control={form.control}
                  name="area"
                  render={({ field }) => (
                    <Select
                      value={field.value || "NONE"}
                      onValueChange={(val) =>
                        field.onChange(val === "NONE" ? "" : val)
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Seleccionar área" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">Sin especificar</SelectItem>
                        {catalogAreas.map((area) => (
                          <SelectItem key={area.id} value={area.nombre}>
                            {area.nombre}
                            {area.sigla ? ` (${area.sigla})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              ) : (
                <Input
                  id="doc-area"
                  placeholder="Ej. Gerencia Legal"
                  {...form.register("area")}
                />
              )}
            </FormField>

            <FormField label="Confidencialidad">
              <Controller
                control={form.control}
                name="confidencialidad"
                render={({ field }) => (
                  <Select
                    value={field.value ?? "NONE"}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar nivel" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Sin especificar</SelectItem>
                      {DOCUMENTO_CONFIDENCIALIDADES.map((nivel) => (
                        <SelectItem key={nivel} value={nivel}>
                          {DOCUMENTO_CONFIDENCIALIDAD_LABELS[nivel]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Tipo documental">
              <Controller
                control={form.control}
                name="tipoDocumental"
                render={({ field }) => (
                  <Select
                    value={field.value ?? "NONE"}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Sin especificar</SelectItem>
                      {catalogTipos.length > 0
                        ? catalogTipos.map((tipo) => (
                            <SelectItem key={tipo.id} value={tipo.codigo}>
                              {tipo.nombre}
                            </SelectItem>
                          ))
                        : TIPOS_DOCUMENTALES.map((tipo) => (
                            <SelectItem key={tipo} value={tipo}>
                              {tipo}
                            </SelectItem>
                          ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label={
                correlativoPreview?.hasSerie && correlativoPreview.autoAsignar
                  ? "Código (automático al guardar)"
                  : "Código (opcional)"
              }
              htmlFor="doc-codigo"
            >
              <div className="space-y-1">
                <div className="flex gap-1.5">
                  <Input
                    id="doc-codigo"
                    placeholder={
                      correlativoPreview?.proximoCodigo ?? "RES-2026-0001"
                    }
                    disabled={isSubmitting || manualCodigoBlocked}
                    {...form.register("codigo")}
                  />
                  {!manualCodigoBlocked && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 shrink-0 px-2.5 text-xs"
                      disabled={
                        (!selectedTipo || selectedTipo === "NONE") &&
                        !correlativoPreview?.proximoCodigo ||
                        isSuggestingCode ||
                        isSubmitting
                      }
                      onClick={() => {
                        if (correlativoPreview?.proximoCodigo) {
                          form.setValue(
                            "codigo",
                            correlativoPreview.proximoCodigo,
                          );
                        } else {
                          void handleSuggestCode();
                        }
                      }}
                      title="Sugerir código correlativo según la serie configurada"
                    >
                      {isSuggestingCode ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="size-3.5" />
                      )}
                    </Button>
                  )}
                </div>
                {correlativoPreview?.hasSerie &&
                  correlativoPreview.proximoCodigo && (
                    <p className="text-[11px] text-muted-foreground">
                      {manualCodigoBlocked
                        ? "Asignación automática obligatoria: "
                        : correlativoPreview.autoAsignar
                          ? "Si lo dejas vacío se asignará: "
                          : "Próximo correlativo de serie: "}
                      <span className="font-mono font-medium text-foreground">
                        {correlativoPreview.proximoCodigo}
                      </span>
                    </p>
                  )}
              </div>
            </FormField>
          </div>

          {!targetFolder && (
            <FormField label="Expediente (opcional)">
              <Controller
                control={form.control}
                name="expedienteId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? "NONE"}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sin expediente asociado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">
                        Sin expediente asociado
                      </SelectItem>
                      {expedientes.map((exp) => (
                        <SelectItem key={exp.id} value={exp.id}>
                          {exp.codigo} — {exp.titulo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          )}

          <FormField label="Descripción (opcional)" htmlFor="doc-desc">
            <Input
              id="doc-desc"
              placeholder="Notas o resumen del documento"
              {...form.register("descripcion")}
            />
          </FormField>

          <DynamicMetadatosFields
            campos={metadatosCampos}
            values={metaValues}
            errors={metaErrors}
            disabled={isSubmitting}
            onChange={(clave, value) => {
              setMetaValues((prev) => ({ ...prev, [clave]: value }));
              setMetaErrors((prev) => {
                if (!prev[clave]) return prev;
                const next = { ...prev };
                delete next[clave];
                return next;
              });
            }}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Subir documento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
