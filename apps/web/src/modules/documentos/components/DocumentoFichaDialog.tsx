import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADOS,
  type DocumentoFichaFormValues,
  documentoFichaSchema,
  TIPOS_DOCUMENTALES,
} from "../schemas/documento.schema";
import type {
  CatalogarDocumentoPayload,
  Documento,
  DocumentoConfidencialidad,
  FolderDocumentItem,
  UpdateDocumentoPayload,
} from "../types/documento.types";
import { validateDynamicMetadatos } from "../utils/metadatos.utils";
import { DynamicMetadatosFields } from "./DynamicMetadatosFields";

const NONE_VALUE = "__NONE__";

export type FichaDialogTarget =
  | { mode: "edit"; documento: Documento }
  | { mode: "catalog"; item: FolderDocumentItem };

interface DocumentoFichaDialogProps {
  target: FichaDialogTarget | null;
  expedientes: Expediente[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onUpdate: (id: string, payload: UpdateDocumentoPayload) => void;
  onCatalog: (payload: CatalogarDocumentoPayload) => void;
}

function FichaFormBody({
  target,
  expedientes,
  isSubmitting,
  errorMessage,
  onClose,
  onUpdate,
  onCatalog,
}: {
  target: FichaDialogTarget;
  expedientes: Expediente[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onUpdate: (id: string, payload: UpdateDocumentoPayload) => void;
  onCatalog: (payload: CatalogarDocumentoPayload) => void;
}) {
  const isEdit = target.mode === "edit";
  const doc = isEdit ? target.documento : null;
  const rawName = isEdit
    ? target.documento.titulo
    : target.item.nombreArchivo.replace(/\.[^.]+$/, "");

  const [isSuggestingCode, setIsSuggestingCode] = useState(false);
  const [metaValues, setMetaValues] = useState<Record<string, unknown>>(
    () => doc?.metadatos ?? {},
  );
  const [metaErrors, setMetaErrors] = useState<Record<string, string>>({});
  const areasQuery = useAreasQuery(true);
  const tiposQuery = useTiposDocumentalesQuery(true);
  const catalogAreas = areasQuery.data ?? [];
  const catalogTipos = tiposQuery.data ?? [];

  const form = useForm<DocumentoFichaFormValues>({
    resolver: zodResolver(documentoFichaSchema),
    defaultValues: {
      titulo: doc?.titulo ?? rawName,
      codigo: doc?.codigo ?? "",
      tipoDocumental: doc?.tipoDocumental ?? NONE_VALUE,
      area: doc?.area ?? "",
      confidencialidad: doc?.confidencialidad ?? "INTERNA",
      estado: doc?.estado ?? "ACTIVO",
      expedienteId: doc?.expedienteId ?? NONE_VALUE,
      descripcion: doc?.descripcion ?? "",
    },
  });

  const selectedTipo = useWatch({
    control: form.control,
    name: "tipoDocumental",
  });
  const currentAreaValue = useWatch({
    control: form.control,
    name: "area",
  });

  const metadatosQuery = useMetadatosCamposQuery({
    tipoDocumentalCodigo:
      selectedTipo && selectedTipo !== NONE_VALUE ? selectedTipo : undefined,
    soloActivos: true,
    incluirGlobales: true,
  });
  const metadatosCampos = metadatosQuery.data ?? [];

  const correlativoPreviewQuery = usePreviewCorrelativoQuery(
    {
      entidad: "DOCUMENTO",
      tipoDocumental:
        selectedTipo && selectedTipo !== NONE_VALUE ? selectedTipo : undefined,
      area: currentAreaValue?.trim() || undefined,
    },
    !isEdit,
  );
  const correlativoPreview = correlativoPreviewQuery.data;
  const manualCodigoBlocked = Boolean(
    !isEdit &&
      correlativoPreview?.hasSerie &&
      !correlativoPreview.permitirManual,
  );

  const handleSuggestCode = async () => {
    if (!selectedTipo || selectedTipo === NONE_VALUE) return;
    setIsSuggestingCode(true);
    try {
      const res = await sugerirCodigoDocumental(selectedTipo);
      form.setValue("codigo", res.codigoSugerido);
    } finally {
      setIsSuggestingCode(false);
    }
  };

  const handleSubmit = (values: DocumentoFichaFormValues) => {
    const metaValidation = validateDynamicMetadatos(
      metadatosCampos,
      metaValues,
    );
    if (!metaValidation.valid) {
      setMetaErrors(metaValidation.errors);
      return;
    }
    setMetaErrors({});

    const tipoDocumental =
      values.tipoDocumental && values.tipoDocumental !== NONE_VALUE
        ? values.tipoDocumental
        : undefined;
    const confidencialidad =
      values.confidencialidad && values.confidencialidad !== NONE_VALUE
        ? (values.confidencialidad as DocumentoConfidencialidad)
        : undefined;
    const expedienteId =
      values.expedienteId && values.expedienteId !== NONE_VALUE
        ? values.expedienteId
        : undefined;

    if (target.mode === "edit") {
      onUpdate(target.documento.id, {
        titulo: values.titulo,
        descripcion: values.descripcion,
        tipoDocumental,
        area: values.area,
        confidencialidad,
        estado: values.estado,
        metadatos: metaValidation.normalized,
      });
    } else {
      onCatalog({
        alfrescoNodeId: target.item.alfrescoNodeId,
        titulo: values.titulo,
        codigo: manualCodigoBlocked ? undefined : values.codigo || undefined,
        descripcion: values.descripcion || undefined,
        tipoDocumental,
        area: values.area || undefined,
        confidencialidad,
        expedienteId,
        metadatos: metaValidation.normalized,
      });
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField
            label="Título documental"
            htmlFor="ficha-titulo"
            required
            error={form.formState.errors.titulo?.message}
          >
            <Input
              id="ficha-titulo"
              placeholder="Ej. Resolución Administrativa N° 045/2026"
              disabled={isSubmitting}
              {...form.register("titulo")}
            />
          </FormField>
        </div>

        {!isEdit && (
          <FormField
            label={
              correlativoPreview?.hasSerie && correlativoPreview.autoAsignar
                ? "Código documental (automático al guardar)"
                : "Código documental (opcional)"
            }
            htmlFor="ficha-codigo"
            error={form.formState.errors.codigo?.message}
          >
            <div className="space-y-1">
              <div className="flex gap-1.5">
                <Input
                  id="ficha-codigo"
                  placeholder={
                    correlativoPreview?.proximoCodigo ?? "Ej. RES-2026-0001"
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
                      (!selectedTipo || selectedTipo === NONE_VALUE) &&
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
                    title="Sugerir código correlativo"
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
        )}

        <FormField
          label="Área / Gerencia"
          htmlFor="ficha-area"
          error={form.formState.errors.area?.message}
        >
          {catalogAreas.length > 0 ? (
            <Controller
              control={form.control}
              name="area"
              render={({ field }) => {
                const hasHistoricArea =
                  Boolean(currentAreaValue) &&
                  !catalogAreas.some((a) => a.nombre === currentAreaValue);
                return (
                  <Select
                    value={field.value || NONE_VALUE}
                    onValueChange={(v) =>
                      field.onChange(v === NONE_VALUE ? "" : v)
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar área" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>Sin especificar</SelectItem>
                      {hasHistoricArea && (
                        <SelectItem value={currentAreaValue}>
                          {currentAreaValue} (histórico)
                        </SelectItem>
                      )}
                      {catalogAreas.map((area) => (
                        <SelectItem key={area.id} value={area.nombre}>
                          {area.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                );
              }}
            />
          ) : (
            <Input
              id="ficha-area"
              placeholder="Ej. Gerencia Legal"
              disabled={isSubmitting}
              {...form.register("area")}
            />
          )}
        </FormField>

        <FormField
          label="Tipo documental"
          error={form.formState.errors.tipoDocumental?.message}
        >
          <Controller
            control={form.control}
            name="tipoDocumental"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>Sin especificar</SelectItem>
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
          label="Confidencialidad"
          error={form.formState.errors.confidencialidad?.message}
        >
          <Controller
            control={form.control}
            name="confidencialidad"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENTO_CONFIDENCIALIDADES.map((level) => (
                    <SelectItem key={level} value={level}>
                      {DOCUMENTO_CONFIDENCIALIDAD_LABELS[level]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        {isEdit ? (
          <FormField
            label="Estado documental"
            error={form.formState.errors.estado?.message}
          >
            <Controller
              control={form.control}
              name="estado"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DOCUMENTO_ESTADOS.map((estado) => (
                      <SelectItem key={estado} value={estado}>
                        {DOCUMENTO_ESTADO_LABELS[estado]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        ) : (
          <FormField
            label="Asociar a expediente (opcional)"
            error={form.formState.errors.expedienteId?.message}
          >
            <Controller
              control={form.control}
              name="expedienteId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Sin expediente" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Sin expediente</SelectItem>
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

        <div className="sm:col-span-2">
          <FormField
            label="Descripción"
            htmlFor="ficha-descripcion"
            error={form.formState.errors.descripcion?.message}
          >
            <Input
              id="ficha-descripcion"
              placeholder="Resumen o notas adicionales del documento"
              disabled={isSubmitting}
              {...form.register("descripcion")}
            />
          </FormField>
        </div>
      </div>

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
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isEdit ? "Guardar ficha" : "Crear ficha"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DocumentoFichaDialog({
  target,
  expedientes,
  isSubmitting,
  errorMessage,
  onClose,
  onUpdate,
  onCatalog,
}: DocumentoFichaDialogProps) {
  const isEdit = target?.mode === "edit";

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) onClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? "Editar ficha documental"
              : "Catalogar archivo de Alfresco"}
          </DialogTitle>
          <DialogDescription>
            {isEdit && target?.mode === "edit"
              ? `Actualiza los metadatos de "${target.documento.nombreArchivo}" y sincroniza el título/descripción con Alfresco.`
              : target?.mode === "catalog"
                ? `Registra una ficha documental en PostgreSQL para "${target.item.nombreArchivo}" sin volver a subir el binario.`
                : ""}
          </DialogDescription>
        </DialogHeader>

        {target && (
          <FichaFormBody
            key={
              target.mode === "edit"
                ? `edit-${target.documento.id}`
                : `cat-${target.item.alfrescoNodeId}`
            }
            target={target}
            expedientes={expedientes}
            isSubmitting={isSubmitting}
            errorMessage={errorMessage}
            onClose={onClose}
            onUpdate={onUpdate}
            onCatalog={onCatalog}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
