import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Tags } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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
  useCamposDocumentoQuery,
  useTiposDocumentalesQuery,
} from "@/modules/catalogos";
import { type Expediente, useExpedientesSelectorQuery } from "@/modules/expedientes";
import { useCarpetaMetadatosEfectivaQuery } from "@/modules/repositorio";
import {
  applyFolderDefaultsToForm,
  findMissingFolderRequiredFields,
} from "../components/form/carpeta-defaults.util";
import { DocumentoCodigoPreviewCard } from "../components/form/DocumentoCodigoPreviewCard";
import { DocumentoMetadatosDinamicosSection } from "../components/form/DocumentoMetadatosDinamicosSection";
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
  DocumentoMetadatosCoraniSection,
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
  DocumentoEstado,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../types";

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
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);

  const createMutation = useCreateDocumentoMutation();
  const updateMutation = useUpdateDocumentoMutation();
  const catalogarMutation = useCatalogarDocumentoMutation();

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    catalogarMutation.isPending;

  const folderMetaQuery = useCarpetaMetadatosEfectivaQuery(
    targetFolder?.folderId ?? null,
    (isCreate || isCatalog) && Boolean(targetFolder?.folderId),
  );
  const resolvedSiteId = useMemo(() => {
    const rawPath =
      folderMetaQuery.data?.alfrescoPath ?? documento?.alfrescoPath ?? "";
    const match = rawPath.match(/\/Sites\/([^/]+)/i);
    return match?.[1]?.trim() || undefined;
  }, [folderMetaQuery.data?.alfrescoPath, documento?.alfrescoPath]);
  const tiposQuery = useTiposDocumentalesQuery(true, true, resolvedSiteId);
  const catalogTipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const camposDocQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO");
  const dynamicCamposDoc = useMemo(
    () => (camposDocQuery.data ?? []).filter((c) => !c.esSistema),
    [camposDocQuery.data],
  );
  const appliedFolderConfigIdRef = useRef<string | null>(null);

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
      codigoOrigen: documento?.codigoOrigen ?? "",
      tipoDocumental: documento?.tipoDocumental ?? NONE_VALUE,
      especialidadCodigo: documento?.especialidadCodigo ?? NONE_VALUE,
      etapaCodigo: documento?.etapaCodigo ?? NONE_VALUE,
      confidencialidad: documento?.confidencialidad ?? "INTERNA",
      estado: documento?.estado ?? "ACTIVO",
      expedienteId: targetFolder
        ? NONE_VALUE
        : (documento?.expedienteId ?? (defaultExpedienteId || NONE_VALUE)),
      descripcion: documento?.descripcion ?? "",
      fechaDocumento: documento?.fechaDocumento ?? "",
      fechaNoIdentificada: documento?.fechaNoIdentificada ?? false,
      responsable: documento?.responsable ?? "",
      elaboro: documento?.elaboro ?? "",
      revisoTexto: (documento?.reviso ?? []).join(", "),
      aprobo: documento?.aprobo ?? "",
      evidenciaAprobacion: documento?.evidenciaAprobacion ?? "",
      palabrasClave: documento?.palabrasClave ?? [],
      proyectosRelacionadosTexto: (documento?.proyectosRelacionados ?? []).join(
        ", ",
      ),
      metadatosExtra: Object.fromEntries(
        Object.entries(documento?.metadatosExtra ?? {}).map(([k, v]) => [
          k,
          typeof v === "string"
            ? v
            : Array.isArray(v)
              ? v.join(", ")
              : v != null
                ? String(v)
                : "",
        ]),
      ),
    },
  });

  const watchedTitulo = useWatch({ control: form.control, name: "titulo" });

  useEffect(() => {
    const cfg = folderMetaQuery.data;
    if (!cfg || appliedFolderConfigIdRef.current === cfg.id) return;
    appliedFolderConfigIdRef.current = cfg.id;
    applyFolderDefaultsToForm(form, cfg);
  }, [folderMetaQuery.data, form]);
  const watchedCodigo = useWatch({ control: form.control, name: "codigo" });
  const watchedTipo = useWatch({ control: form.control, name: "tipoDocumental" });
  const watchedEtapa = useWatch({ control: form.control, name: "etapaCodigo" });
  const watchedEspecialidad = useWatch({
    control: form.control,
    name: "especialidadCodigo",
  });
  const watchedConfidencialidad = useWatch({
    control: form.control,
    name: "confidencialidad",
  });
  const watchedEstado = useWatch({ control: form.control, name: "estado" });
  const watchedExpedienteId = useWatch({
    control: form.control,
    name: "expedienteId",
  });
  const watchedResponsable = useWatch({
    control: form.control,
    name: "responsable",
  });
  const watchedMetadatosExtra = useWatch({
    control: form.control,
    name: "metadatosExtra",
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
    return items;
  }, [isCreate, selectedFile, watchedTitulo]);

  const handleSelectFile = (file: File | null) => {
    setSelectedFile(file);
    setFileError(null);
    if (file && !form.getValues("titulo").trim()) {
      form.setValue("titulo", file.name.replace(/\.[^.]+$/, ""), {
        shouldValidate: true,
      });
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
    });
  };

  const handleSubmitForm = (values: DocumentoFichaFormValues) => {
    setSubmitError(null);

    if (isCreate && !selectedFile) {
      setFileError("Seleccione o arrastre un archivo para continuar.");
      focusElementById("doc-file-dropzone");
      return;
    }

    const folderRequired = folderMetaQuery.data?.camposObligatorios ?? [];
    if ((isCreate || isCatalog) && folderRequired.length > 0) {
      const missingFields = findMissingFolderRequiredFields(
        values,
        folderRequired,
        camposDocQuery.data ?? [],
      );
      if (missingFields.length > 0) {
        setSubmitError(
          `Esta carpeta exige completar los siguientes metadatos obligatorios: ${missingFields.join(", ")}.`,
        );
        return;
      }
    }

    setFileError(null);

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

    const especialidadCodigo =
      values.especialidadCodigo && values.especialidadCodigo !== NONE_VALUE
        ? values.especialidadCodigo
        : undefined;
    const etapaCodigo =
      values.etapaCodigo && values.etapaCodigo !== NONE_VALUE
        ? values.etapaCodigo
        : undefined;
    const reviso = (values.revisoTexto ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const proyectosRelacionados = (values.proyectosRelacionadosTexto ?? "")
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    const cleanExtra: Record<string, string> = {};
    for (const [k, raw] of Object.entries(values.metadatosExtra ?? {})) {
      const trimmed = raw.trim();
      if (trimmed) cleanExtra[k] = trimmed;
    }

    if (isCreate && selectedFile) {
      createMutation.mutate(
        {
          file: selectedFile,
          titulo: values.titulo,
          codigoOrigen: values.codigoOrigen?.trim() || undefined,
          tipoDocumental,
          especialidadCodigo,
          etapaCodigo,
          confidencialidad,
          expedienteId,
          proyectoCodigo: targetFolder ? selectedExpediente?.codigo : undefined,
          parentFolderId: targetFolder?.folderId,
          descripcion: values.descripcion.trim() || undefined,
          fechaDocumento: values.fechaNoIdentificada
            ? undefined
            : values.fechaDocumento || undefined,
          fechaNoIdentificada: values.fechaNoIdentificada ?? false,
          responsable: values.responsable?.trim() || undefined,
          elaboro: values.elaboro?.trim() || undefined,
          reviso: reviso.length ? reviso : undefined,
          aprobo: values.aprobo?.trim() || undefined,
          evidenciaAprobacion: values.evidenciaAprobacion?.trim() || undefined,
          palabrasClave: values.palabrasClave?.length
            ? values.palabrasClave
            : undefined,
          proyectosRelacionados: proyectosRelacionados.length
            ? proyectosRelacionados
            : undefined,
          metadatosExtra:
            Object.keys(cleanExtra).length > 0 ? cleanExtra : undefined,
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
            codigoOrigen: values.codigoOrigen?.trim() || undefined,
            tipoDocumental,
            especialidadCodigo,
            etapaCodigo,
            confidencialidad,
            estado: values.estado as DocumentoEstado,
            fechaDocumento: values.fechaNoIdentificada
              ? undefined
              : values.fechaDocumento || undefined,
            fechaNoIdentificada: values.fechaNoIdentificada ?? false,
            responsable: values.responsable?.trim() || undefined,
            elaboro: values.elaboro?.trim() || undefined,
            reviso,
            aprobo: values.aprobo?.trim() || undefined,
            evidenciaAprobacion:
              values.evidenciaAprobacion?.trim() || undefined,
            palabrasClave: values.palabrasClave ?? [],
            proyectosRelacionados,
            metadatosExtra: cleanExtra,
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
          codigo: values.codigo.trim() || undefined,
          descripcion: values.descripcion.trim() || undefined,
          tipoDocumental,
          confidencialidad,
          expedienteId,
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

      {(isCreate || isCatalog) && folderMetaQuery.data && (
        <div className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
          <Tags className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-0.5">
            <p className="font-medium">
              Metadatos por carpeta activos
              {folderMetaQuery.data.inheritedFromName
                ? ` (heredados de "${folderMetaQuery.data.inheritedFromName}")`
                : ""}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Se precargaron los valores por defecto configurados para esta
              carpeta.
              {folderMetaQuery.data.camposObligatorios.length > 0 &&
                ` Campos obligatorios: ${folderMetaQuery.data.camposObligatorios.length}.`}
            </p>
          </div>
        </div>
      )}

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

          {!isEdit && (
            <DocumentoCodigoPreviewCard
              folderId={targetFolder?.folderId}
              proyectoCodigo={selectedExpediente?.codigo}
              etapaCodigo={watchedEtapa}
              especialidadCodigo={watchedEspecialidad}
              tipoDocumentalCodigo={activeTipoCodigo}
              confidencialidad={watchedConfidencialidad}
              estado={watchedEstado}
              responsable={watchedResponsable}
              metadatosExtra={watchedMetadatosExtra}
              selectedFileName={selectedFile?.name ?? linkedFile.fileName ?? undefined}
            />
          )}

          <DocumentoClasificacionSection
            form={form}
            isEdit={isEdit}
            isSubmitting={isSubmitting}
            targetFolder={targetFolder}
            catalogTipos={catalogTipos}
            selectedCatalogTipo={selectedCatalogTipo}
            expedientes={expedientes}
            descripcionLength={(watchedDescripcion ?? "").length}
          />

          <DocumentoMetadatosCoraniSection
            form={form}
            isSubmitting={isSubmitting}
            siteId={resolvedSiteId}
          />

          <DocumentoMetadatosDinamicosSection
            form={form}
            camposDinamicos={dynamicCamposDoc}
            camposVisibles={folderMetaQuery.data?.camposVisibles}
            camposObligatorios={folderMetaQuery.data?.camposObligatorios}
            isSubmitting={isSubmitting}
            siteId={resolvedSiteId}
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
          watchedEstado={watchedEstado as DocumentoEstado}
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
