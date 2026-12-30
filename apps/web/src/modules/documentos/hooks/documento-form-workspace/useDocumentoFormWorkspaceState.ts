import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  useCamposDocumentoQuery,
  useTiposDocumentalesQuery,
  fechaDeHoy,
} from "@/modules/catalogos";
import { useFormatosPermitidos } from "@/modules/catalogos/hooks/useFormatosPermitidos";
import { useDocumentosNavStore } from "@/store";
import { useCarpetaMetadatosEfectivaQuery } from "@/modules/repositorio";
import { applyFolderDefaultsToForm } from "@/modules/documentos/components/form/carpeta-defaults.util";
import { type PreviewDocumentTarget } from "@/modules/documentos/components/DocumentoPreviewDialog";
import {
  type ChecklistItem,
  getFormPageMeta,
  type LinkedFileInfo,
  NONE_VALUE,
} from "@/modules/documentos/components/form";
import {
  useCatalogarDocumentoMutation,
  useCreateDocumentoMutation,
  useUpdateDocumentoMutation,
} from "@/modules/documentos/hooks";
import {
  type DocumentoFichaFormValues,
  documentoFichaSchema,
} from "@/modules/documentos/schemas";
import type { Documento } from "@/modules/documentos/types";
import { useAutocompletarDesdeArchivo } from "./useAutocompletarDesdeArchivo";
import { type DocumentoFormWorkspaceProps } from "@/modules/documentos/components/documento-form-page/DocumentoFormWorkspaceProps";

export function useDocumentoFormWorkspaceState({
  mode,
  documento,
  catalogItem,
  catalogNodeId,
  targetFolder,
  defaultExpedienteId,
  expedientes,
}: DocumentoFormWorkspaceProps) {
  const isCreate = mode === "create";
  const isEdit = mode === "edit";
  const isCatalog = mode === "catalog";
  const [selectedFile, setSelectedFile] = useState<File | null>(() =>
    isCreate ? useDocumentosNavStore.getState().pendingFile : null,
  );
  useEffect(() => {
    useDocumentosNavStore.getState().setPendingFile(null);
  }, []);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Documento | null>(null);
  const [revision, setRevision] = useState<DocumentoFichaFormValues | null>(
    null,
  );
  const [previewTarget, setPreviewTarget] =
    useState<PreviewDocumentTarget | null>(null);
  const createMutation = useCreateDocumentoMutation();
  const updateMutation = useUpdateDocumentoMutation();
  const catalogarMutation = useCatalogarDocumentoMutation();
  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    catalogarMutation.isPending;
  // Los metadatos a pedir salen del sitio de la carpeta o del propio archivo.
  const configNodeId =
    targetFolder?.folderId ??
    (isEdit
      ? documento?.alfrescoNodeId
      : (catalogItem?.alfrescoNodeId ?? catalogNodeId)) ??
    null;
  const folderMetaQuery = useCarpetaMetadatosEfectivaQuery(
    configNodeId,
    Boolean(configNodeId),
  );
  const resolvedSiteId = useMemo(() => {
    const rawPath =
      folderMetaQuery.data?.alfrescoPath ?? documento?.alfrescoPath ?? "";
    const match = rawPath.match(/\/Sites\/([^/]+)/i);
    return match?.[1]?.trim() || undefined;
  }, [folderMetaQuery.data?.alfrescoPath, documento?.alfrescoPath]);
  const tiposQuery = useTiposDocumentalesQuery(true, true, resolvedSiteId);
  const catalogTipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const camposDocQuery = useCamposDocumentoQuery(
    true,
    true,
    "DOCUMENTO",
    targetFolder?.siteId ?? resolvedSiteId,
  );
  const appliedFolderConfigIdRef = useRef<string | null>(null);
  const initialTitle = isEdit
    ? (documento?.titulo ?? "")
    : isCatalog
      ? (catalogItem?.nombreArchivo.replace(/\.[^.]+$/, "") ?? "")
      : (selectedFile?.name.replace(/\.[^.]+$/, "") ?? "");
  const form = useForm<DocumentoFichaFormValues>({
    resolver: zodResolver(documentoFichaSchema),
    defaultValues: {
      titulo: initialTitle,
      codigo: documento?.codigo ?? "",
      codigoOrigen: documento?.codigoOrigen ?? "",
      tipoDocumental: documento?.tipoDocumental ?? NONE_VALUE,
      especialidadCodigo: documento?.especialidadCodigo ?? NONE_VALUE,
      etapaCodigo: documento?.etapaCodigo ?? NONE_VALUE,
      confidencialidad: documento?.confidencialidad ?? NONE_VALUE,
      estado: documento?.estado ?? "",
      expedienteId: targetFolder
        ? NONE_VALUE
        : (documento?.expedienteId ?? (defaultExpedienteId || NONE_VALUE)),
      descripcion: documento?.descripcion ?? "",
      fechaDocumento: documento?.fechaDocumento ?? (isEdit ? "" : fechaDeHoy()),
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
    if (isEdit || !cfg || appliedFolderConfigIdRef.current === cfg.id) return;
    appliedFolderConfigIdRef.current = cfg.id;
    applyFolderDefaultsToForm(form, cfg);
  }, [isEdit, folderMetaQuery.data, form]);
  const watchedCodigo = useWatch({ control: form.control, name: "codigo" });
  const watchedTipo = useWatch({
    control: form.control,
    name: "tipoDocumental",
  });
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
  const watchedFecha = useWatch({
    control: form.control,
    name: "fechaDocumento",
  });
  const watchedSinFecha = useWatch({
    control: form.control,
    name: "fechaNoIdentificada",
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
  const { motivoRechazo } = useFormatosPermitidos();
  const handleSelectFile = (file: File | null) => {
    const motivo = file && motivoRechazo(file.name);
    setSelectedFile(motivo ? null : file);
    setFileError(motivo);
    if (file && !motivo && !form.getValues("titulo").trim()) {
      form.setValue("titulo", file.name.replace(/\.[^.]+$/, ""), {
        shouldValidate: true,
      });
    }
  };
  const camposRellenados = useAutocompletarDesdeArchivo(
    form,
    isCreate ? selectedFile : null,
    folderMetaQuery.data?.camposVisibles ?? [],
  );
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

  return {
    isCreate,
    isEdit,
    isCatalog,
    selectedFile,
    fileError,
    setFileError,
    submitError,
    setSubmitError,
    previewTarget,
    setPreviewTarget,
    createMutation,
    updateMutation,
    catalogarMutation,
    isSubmitting,
    folderMetaQuery,
    resolvedSiteId,
    catalogTipos,
    camposDocQuery,
    form,
    watchedCodigo,
    watchedEtapa,
    watchedEspecialidad,
    watchedConfidencialidad,
    watchedEstado,
    watchedResponsable,
    watchedMetadatosExtra,
    watchedDescripcion,
    watchedFecha: watchedSinFecha ? undefined : watchedFecha,
    activeTipoCodigo,
    selectedCatalogTipo,
    selectedExpediente,
    linkedFile,
    pageMeta,
    checklist,
    handleSelectFile,
    handleOpenPreview,
    camposRellenados,
    resultado,
    setResultado,
    revision,
    setRevision,
  };
}
