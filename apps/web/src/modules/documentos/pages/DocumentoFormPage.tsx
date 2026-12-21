import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ErrorAlert, PageContainer } from "@/components/common";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import {
  sugerirCodigoDocumental,
  useMetadatosCamposQuery,
  usePreviewCorrelativoQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import { type Expediente, useExpedientesSelectorQuery } from "@/modules/expedientes";
import {
  DocumentoPreviewDialog,
  type PreviewDocumentTarget,
} from "../components/DocumentoPreviewDialog";
import {
  type ChecklistItem,
  DocumentoClasificacionSection,
  DocumentoFileSection,
  DocumentoFormHeader,
  type DocumentoFormLocationState,
  type DocumentoFormMode,
  DocumentoFormSkeleton,
  DocumentoFormSummary,
  DocumentoMetadatosSection,
  focusElementById,
  getFormPageMeta,
  type LinkedFileInfo,
  NONE_VALUE,
} from "../components/form";
import {
  useCatalogarDocumentoMutation,
  useCreateDocumentoMutation,
  useDocumentoQuery,
  useUpdateDocumentoMutation,
} from "../hooks";
import {
  type DocumentoFichaFormValues,
  documentoFichaSchema,
} from "../schemas";
import type {
  Documento,
  DocumentoConfidencialidad,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../types";
import {
  dedupeMetadatosCampos,
  validateDynamicMetadatos,
} from "../utils/metadatos.utils";

export type { DocumentoFormLocationState, DocumentoFormMode };

interface DocumentoFormWorkspaceProps {
  mode: DocumentoFormMode;
  documento: Documento | null;
  catalogItem: FolderDocumentItem | null;
  catalogNodeId: string | null;
  targetFolder: SelectedSpaceFolder | null;
  defaultExpedienteId: string;
  expedientes: Expediente[];
  onBack: () => void;
  onSuccess: () => void;
}

function DocumentoFormWorkspace({
  mode,
  documento,
  catalogItem,
  catalogNodeId,
  targetFolder,
  defaultExpedienteId,
  expedientes,
  onBack,
  onSuccess,
}: DocumentoFormWorkspaceProps) {
  const isCreate = mode === "create";
  const isEdit = mode === "edit";
  const isCatalog = mode === "catalog";

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuggestingCode, setIsSuggestingCode] = useState(false);
  const [metaValues, setMetaValues] = useState<Record<string, unknown>>(
    () => documento?.metadatos ?? {},
  );
  const [metaErrors, setMetaErrors] = useState<Record<string, string>>({});
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);

  const createMutation = useCreateDocumentoMutation();
  const updateMutation = useUpdateDocumentoMutation();
  const catalogarMutation = useCatalogarDocumentoMutation();

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    catalogarMutation.isPending;

  const tiposQuery = useTiposDocumentalesQuery(true);
  const catalogTipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);

  const initialTitle = isEdit
    ? (documento?.titulo ?? "")
    : isCatalog
      ? (catalogItem?.nombreArchivo.replace(/\.[^.]+$/, "") ?? "")
      : "";

  const form = useForm<DocumentoFichaFormValues>({
    resolver: zodResolver(documentoFichaSchema),
    defaultValues: {
      titulo: initialTitle,
      codigo: documento?.codigo ?? "",
      tipoDocumental: documento?.tipoDocumental ?? NONE_VALUE,
      confidencialidad: documento?.confidencialidad ?? "INTERNA",
      estado: documento?.estado ?? "ACTIVO",
      expedienteId: targetFolder
        ? NONE_VALUE
        : (documento?.expedienteId ?? (defaultExpedienteId || NONE_VALUE)),
      descripcion: documento?.descripcion ?? "",
    },
  });

  const watchedTitulo = useWatch({ control: form.control, name: "titulo" });
  const watchedCodigo = useWatch({ control: form.control, name: "codigo" });
  const watchedTipo = useWatch({ control: form.control, name: "tipoDocumental" });
  const watchedConfidencialidad = useWatch({
    control: form.control,
    name: "confidencialidad",
  });
  const watchedEstado = useWatch({ control: form.control, name: "estado" });
  const watchedExpedienteId = useWatch({
    control: form.control,
    name: "expedienteId",
  });
  const watchedDescripcion = useWatch({
    control: form.control,
    name: "descripcion",
  });

  const activeTipoCodigo =
    watchedTipo && watchedTipo !== NONE_VALUE ? watchedTipo : undefined;

  const selectedCatalogTipo = useMemo(
    () =>
      activeTipoCodigo
        ? (catalogTipos.find((t) => t.codigo === activeTipoCodigo) ?? null)
        : null,
    [activeTipoCodigo, catalogTipos],
  );

  const metadatosQuery = useMetadatosCamposQuery({
    tipoDocumentalCodigo: activeTipoCodigo,
    soloActivos: true,
    incluirGlobales: true,
  });
  const metadatosCampos = useMemo(
    () => metadatosQuery.data ?? [],
    [metadatosQuery.data],
  );
  const uniqueMetadatosCampos = useMemo(
    () => dedupeMetadatosCampos(metadatosCampos),
    [metadatosCampos],
  );

  const correlativoPreviewQuery = usePreviewCorrelativoQuery(
    { entidad: "DOCUMENTO", tipoDocumental: activeTipoCodigo },
    !isEdit,
  );
  const correlativoPreview = correlativoPreviewQuery.data;
  const manualCodigoBlocked = Boolean(
    !isEdit &&
      correlativoPreview?.hasSerie &&
      !correlativoPreview.permitirManual,
  );

  const selectedExpediente = useMemo(
    () =>
      watchedExpedienteId && watchedExpedienteId !== NONE_VALUE
        ? (expedientes.find((e) => e.id === watchedExpedienteId) ?? null)
        : null,
    [expedientes, watchedExpedienteId],
  );

  const linkedFile: LinkedFileInfo = {
    nodeId: isEdit
      ? (documento?.alfrescoNodeId ?? null)
      : (catalogItem?.alfrescoNodeId ?? catalogNodeId),
    fileName: isEdit ? documento?.nombreArchivo : catalogItem?.nombreArchivo,
    mimeType: isEdit ? documento?.mimeType : catalogItem?.mimeType,
    sizeBytes: isEdit ? documento?.tamanoBytes : catalogItem?.tamanoBytes,
    versionLabel: isEdit ? documento?.versionLabel : catalogItem?.versionLabel,
    path: isEdit
      ? documento?.alfrescoPath
      : (catalogItem?.alfrescoPath ?? targetFolder?.displayPath),
  };

  const pageMeta = getFormPageMeta(mode, documento);

  const checklist = useMemo<ChecklistItem[]>(() => {
    const items: ChecklistItem[] = [];
    if (isCreate) {
      items.push({
        id: "doc-file-dropzone",
        label: "Archivo adjunto",
        done: Boolean(selectedFile),
      });
    }
    items.push({
      id: "doc-titulo",
      label: "Título documental",
      done: Boolean(watchedTitulo?.trim()),
    });

    for (const campo of uniqueMetadatosCampos) {
      if (!campo.obligatorio) continue;
      const val = metaValues[campo.clave];
      const done =
        campo.tipoDato === "BOOLEANO"
          ? val === true || val === false || val === "true" || val === "false"
          : val !== undefined && val !== null && String(val).trim().length > 0;
      items.push({
        id: `dyn-meta-${campo.clave}`,
        label: campo.etiqueta,
        done,
      });
    }
    return items;
  }, [isCreate, metaValues, selectedFile, uniqueMetadatosCampos, watchedTitulo]);

  const handleSelectFile = (file: File | null) => {
    setSelectedFile(file);
    setFileError(null);
    if (file && !form.getValues("titulo").trim()) {
      form.setValue("titulo", file.name.replace(/\.[^.]+$/, ""), {
        shouldValidate: true,
      });
    }
  };

  const handleSuggestCode = async () => {
    if (correlativoPreview?.proximoCodigo) {
      form.setValue("codigo", correlativoPreview.proximoCodigo);
      return;
    }
    if (!activeTipoCodigo) return;
    setIsSuggestingCode(true);
    try {
      const res = await sugerirCodigoDocumental(activeTipoCodigo);
      form.setValue("codigo", res.codigoSugerido);
    } finally {
      setIsSuggestingCode(false);
    }
  };

  const handleOpenPreview = () => {
    if (!linkedFile.nodeId) return;
    setPreviewTarget({
      nodeId: linkedFile.nodeId,
      fileName: linkedFile.fileName ?? "documento",
      title: watchedTitulo?.trim() || linkedFile.fileName || "Vista previa",
      mimeType: linkedFile.mimeType ?? undefined,
      shareUrl: catalogItem?.shareUrl,
      tipoDocumental: activeTipoCodigo,
      metadatos: metaValues,
    });
  };

  const handleSubmitForm = (values: DocumentoFichaFormValues) => {
    setSubmitError(null);

    if (isCreate && !selectedFile) {
      setFileError("Seleccione o arrastre un archivo para continuar.");
      focusElementById("doc-file-dropzone");
      return;
    }

    const metaValidation = validateDynamicMetadatos(
      metadatosCampos,
      metaValues,
    );
    if (!metaValidation.valid) {
      setMetaErrors(metaValidation.errors);
      const firstErrorKey = Object.keys(metaValidation.errors)[0];
      if (firstErrorKey) focusElementById(`dyn-meta-${firstErrorKey}`);
      return;
    }

    setFileError(null);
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
      !targetFolder &&
      values.expedienteId &&
      values.expedienteId !== NONE_VALUE
        ? values.expedienteId
        : undefined;

    if (isCreate && selectedFile) {
      createMutation.mutate(
        {
          file: selectedFile,
          titulo: values.titulo,
          codigo: manualCodigoBlocked
            ? undefined
            : values.codigo.trim() || undefined,
          tipoDocumental,
          confidencialidad,
          expedienteId,
          parentFolderId: targetFolder?.folderId,
          descripcion: values.descripcion.trim() || undefined,
          metadatos: metaValidation.normalized,
        },
        {
          onSuccess,
          onError: (err) => setSubmitError(getApiErrorMessage(err)),
        },
      );
      return;
    }

    if (isEdit && documento) {
      updateMutation.mutate(
        {
          id: documento.id,
          payload: {
            titulo: values.titulo,
            descripcion: values.descripcion,
            tipoDocumental,
            confidencialidad,
            estado: values.estado,
            metadatos: metaValidation.normalized,
          },
        },
        {
          onSuccess,
          onError: (err) => setSubmitError(getApiErrorMessage(err)),
        },
      );
      return;
    }

    if (isCatalog) {
      if (!linkedFile.nodeId) {
        setSubmitError("No se encontró el identificador del nodo de Alfresco.");
        return;
      }
      catalogarMutation.mutate(
        {
          alfrescoNodeId: linkedFile.nodeId,
          titulo: values.titulo,
          codigo: manualCodigoBlocked
            ? undefined
            : values.codigo.trim() || undefined,
          descripcion: values.descripcion.trim() || undefined,
          tipoDocumental,
          confidencialidad,
          expedienteId,
          metadatos: metaValidation.normalized,
        },
        {
          onSuccess,
          onError: (err) => setSubmitError(getApiErrorMessage(err)),
        },
      );
    }
  };

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      <DocumentoFormHeader
        meta={pageMeta}
        isSubmitting={isSubmitting}
        canPreview={Boolean(linkedFile.nodeId)}
        onBack={onBack}
        onPreview={handleOpenPreview}
      />

      {submitError && <ErrorAlert message={submitError} />}

      <form
        id="documento-page-form"
        onSubmit={form.handleSubmit(handleSubmitForm)}
        noValidate
        className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_330px]"
      >
        <div className="min-w-0 space-y-3.5">
          <DocumentoFileSection
            isCreate={isCreate}
            isSubmitting={isSubmitting}
            selectedFile={selectedFile}
            fileError={fileError}
            targetFolder={targetFolder}
            linkedFile={linkedFile}
            onSelectFile={handleSelectFile}
            onPreview={handleOpenPreview}
          />

          <DocumentoClasificacionSection
            form={form}
            isEdit={isEdit}
            isSubmitting={isSubmitting}
            targetFolder={targetFolder}
            catalogTipos={catalogTipos}
            selectedCatalogTipo={selectedCatalogTipo}
            activeTipoCodigo={activeTipoCodigo}
            correlativoPreview={correlativoPreview}
            manualCodigoBlocked={manualCodigoBlocked}
            isSuggestingCode={isSuggestingCode}
            expedientes={expedientes}
            descripcionLength={(watchedDescripcion ?? "").length}
            onSuggestCode={() => void handleSuggestCode()}
          />

          <DocumentoMetadatosSection
            campos={metadatosCampos}
            values={metaValues}
            errors={metaErrors}
            disabled={isSubmitting}
            isLoading={metadatosQuery.isLoading}
            isFetching={metadatosQuery.isFetching}
            selectedCatalogTipo={selectedCatalogTipo}
            activeTipoCodigo={activeTipoCodigo}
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
        </div>

        <DocumentoFormSummary
          meta={pageMeta}
          isEdit={isEdit}
          isSubmitting={isSubmitting}
          documento={documento}
          targetFolder={targetFolder}
          selectedExpediente={selectedExpediente}
          selectedCatalogTipo={selectedCatalogTipo}
          activeTipoCodigo={activeTipoCodigo}
          watchedCodigo={watchedCodigo}
          watchedConfidencialidad={watchedConfidencialidad}
          watchedEstado={watchedEstado}
          correlativoPreview={correlativoPreview}
          manualCodigoBlocked={manualCodigoBlocked}
          checklist={checklist}
          onBack={onBack}
        />
      </form>

      <DocumentoPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </PageContainer>
  );
}

interface DocumentoFormPageProps {
  mode: DocumentoFormMode;
}

export function DocumentoFormPage({ mode }: DocumentoFormPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id, nodeId } = useParams<{ id?: string; nodeId?: string }>();
  const [searchParams] = useSearchParams();

  const locationState = (location.state ??
    null) as DocumentoFormLocationState | null;

  const returnTo = locationState?.returnTo || "/documentos";
  const returnFolder =
    locationState?.returnFolder ?? locationState?.targetFolder ?? null;
  const defaultExpedienteId = searchParams.get("expedienteId") ?? "";

  const expedientesQuery = useExpedientesSelectorQuery();
  const expedientes = expedientesQuery.data?.data ?? [];

  const documentoQuery = useDocumentoQuery(
    mode === "edit" ? (id ?? null) : null,
    mode === "edit" ? locationState?.documento : undefined,
  );

  const handleReturn = () => {
    navigate(returnTo, {
      state: returnFolder ? { restoreFolder: returnFolder } : undefined,
    });
  };

  if (mode === "edit") {
    if (documentoQuery.isLoading) {
      return <DocumentoFormSkeleton />;
    }

    if (documentoQuery.isError || !documentoQuery.data) {
      return (
        <PageContainer className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleReturn}
            >
              <ArrowLeft className="size-3.5" />
              Volver a documentos
            </Button>
          </div>
          <ErrorAlert
            message={
              documentoQuery.isError
                ? getApiErrorMessage(documentoQuery.error)
                : "No se encontró el documento solicitado."
            }
          />
        </PageContainer>
      );
    }
  }

  const workspaceKey =
    mode === "edit"
      ? `edit-${documentoQuery.data?.id ?? id}`
      : mode === "catalog"
        ? `catalog-${nodeId ?? "unknown"}`
        : `create-${locationState?.targetFolder?.folderId ?? "root"}-${defaultExpedienteId}`;

  return (
    <DocumentoFormWorkspace
      key={workspaceKey}
      mode={mode}
      documento={mode === "edit" ? (documentoQuery.data ?? null) : null}
      catalogItem={
        mode === "catalog" ? (locationState?.catalogItem ?? null) : null
      }
      catalogNodeId={mode === "catalog" ? (nodeId ?? null) : null}
      targetFolder={
        mode === "create" || mode === "catalog"
          ? (locationState?.targetFolder ?? null)
          : null
      }
      defaultExpedienteId={defaultExpedienteId}
      expedientes={expedientes}
      onBack={handleReturn}
      onSuccess={handleReturn}
    />
  );
}
