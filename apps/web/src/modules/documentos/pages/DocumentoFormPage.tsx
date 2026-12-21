import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  FilePlus2,
  FolderOpen,
  Layers,
  Loader2,
  Lock,
  Save,
  Shield,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { type DragEvent, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ErrorAlert, PageContainer } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  DISPOSICION_FINAL_LABELS,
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
import { DynamicMetadatosFields } from "../components/DynamicMetadatosFields";
import {
  useCatalogarDocumentoMutation,
  useCreateDocumentoMutation,
  useDocumentoQuery,
  useUpdateDocumentoMutation,
} from "../hooks/useDocumentos";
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
  Documento,
  DocumentoConfidencialidad,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../types/documento.types";
import { getFileTypeVisual } from "../utils/file.utils";
import {
  dedupeMetadatosCampos,
  validateDynamicMetadatos,
} from "../utils/metadatos.utils";

const NONE_VALUE = "__NONE__";

export type DocumentoFormMode = "create" | "edit" | "catalog";

export interface DocumentoFormLocationState {
  targetFolder?: SelectedSpaceFolder | null;
  documento?: Documento;
  catalogItem?: FolderDocumentItem;
  returnTo?: string;
  returnFolder?: SelectedSpaceFolder | null;
}

const CONFIDENCIALIDAD_STYLES: Record<
  DocumentoConfidencialidad,
  { dot: string; active: string }
> = {
  PUBLICA: {
    dot: "bg-emerald-500",
    active:
      "border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  INTERNA: {
    dot: "bg-sky-500",
    active:
      "border-sky-500/45 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  CONFIDENCIAL: {
    dot: "bg-amber-500",
    active:
      "border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  RESERVADA: {
    dot: "bg-rose-500",
    active:
      "border-rose-500/45 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  },
};

function focusElementById(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  if (typeof el.focus === "function") {
    el.focus();
  }
}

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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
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
      area: documento?.area ?? "",
      confidencialidad: documento?.confidencialidad ?? "INTERNA",
      estado: documento?.estado ?? "ACTIVO",
      expedienteId:
        targetFolder
          ? NONE_VALUE
          : (documento?.expedienteId ?? (defaultExpedienteId || NONE_VALUE)),
      descripcion: documento?.descripcion ?? "",
    },
  });

  const watchedTitulo = useWatch({ control: form.control, name: "titulo" });
  const watchedCodigo = useWatch({ control: form.control, name: "codigo" });
  const watchedTipo = useWatch({ control: form.control, name: "tipoDocumental" });
  const watchedArea = useWatch({ control: form.control, name: "area" });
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
        ? catalogTipos.find((t) => t.codigo === activeTipoCodigo) ?? null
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
    {
      entidad: "DOCUMENTO",
      tipoDocumental: activeTipoCodigo,
    },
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
        ? expedientes.find((e) => e.id === watchedExpedienteId) ?? null
        : null,
    [expedientes, watchedExpedienteId],
  );

  const applyFile = (file: File | null) => {
    setSelectedFile(file);
    setFileError(null);
    if (file && !form.getValues("titulo").trim()) {
      form.setValue("titulo", file.name.replace(/\.[^.]+$/, ""), {
        shouldValidate: true,
      });
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) {
      applyFile(dropped);
    }
  };

  const handleSuggestCode = async () => {
    if (!activeTipoCodigo) return;
    setIsSuggestingCode(true);
    try {
      const res = await sugerirCodigoDocumental(activeTipoCodigo);
      form.setValue("codigo", res.codigoSugerido);
    } finally {
      setIsSuggestingCode(false);
    }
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
      if (firstErrorKey) {
        focusElementById(`dyn-meta-${firstErrorKey}`);
      }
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
          area: values.area.trim() || undefined,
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
            area: values.area,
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
      const nodeId = catalogItem?.alfrescoNodeId ?? catalogNodeId;
      if (!nodeId) {
        setSubmitError("No se encontró el identificador del nodo de Alfresco.");
        return;
      }
      catalogarMutation.mutate(
        {
          alfrescoNodeId: nodeId,
          titulo: values.titulo,
          codigo: manualCodigoBlocked
            ? undefined
            : values.codigo.trim() || undefined,
          descripcion: values.descripcion.trim() || undefined,
          tipoDocumental,
          area: values.area.trim() || undefined,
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

  // Checklist de requisitos en tiempo real
  const checklist = useMemo(() => {
    const items: { id: string; label: string; done: boolean }[] = [];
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

  const completedChecks = checklist.filter((i) => i.done).length;
  const allChecksDone = completedChecks === checklist.length;

  // Linked file visual info (for edit/catalog modes)
  const linkedFileName = isEdit
    ? documento?.nombreArchivo
    : catalogItem?.nombreArchivo;
  const linkedMimeType = isEdit ? documento?.mimeType : catalogItem?.mimeType;
  const linkedSize = isEdit ? documento?.tamanoBytes : catalogItem?.tamanoBytes;
  const linkedVersion = isEdit
    ? documento?.versionLabel
    : catalogItem?.versionLabel;
  const linkedPath = isEdit
    ? documento?.alfrescoPath
    : (catalogItem?.alfrescoPath ?? targetFolder?.displayPath);
  const linkedNodeId = isEdit
    ? documento?.alfrescoNodeId
    : (catalogItem?.alfrescoNodeId ?? catalogNodeId);

  const selectedFileVisual = selectedFile
    ? getFileTypeVisual(selectedFile.name, selectedFile.type)
    : null;
  const linkedFileVisual = getFileTypeVisual(linkedFileName, linkedMimeType);
  const LinkedIcon = linkedFileVisual.icon;

  const pageMeta = isCreate
    ? {
        title: "Subir nuevo documento",
        badge: "Nuevo registro",
        subtitle:
          "Adjunta el archivo para Alfresco y completa su ficha y campos dinámicos.",
        submitLabel: "Subir y registrar",
        submitIcon: Upload,
      }
    : isEdit
      ? {
          title: "Editar ficha documental",
          badge: documento?.codigo ? documento.codigo : "Edición",
          subtitle:
            "Actualiza clasificación y metadatos dinámicos sincronizados con Alfresco.",
          submitLabel: "Guardar cambios",
          submitIcon: Save,
        }
      : {
          title: "Catalogar archivo de Alfresco",
          badge: "Catalogación",
          subtitle:
            "Crea la ficha documental en PostgreSQL sin volver a subir el archivo.",
          submitLabel: "Crear ficha",
          submitIcon: FilePlus2,
        };

  const SubmitIcon = pageMeta.submitIcon;

  const handleOpenPreview = () => {
    if (!linkedNodeId) return;
    setPreviewTarget({
      nodeId: linkedNodeId,
      fileName: linkedFileName ?? "documento",
      title: watchedTitulo?.trim() || linkedFileName || "Vista previa",
      mimeType: linkedMimeType,
      shareUrl: catalogItem?.shareUrl,
      tipoDocumental: activeTipoCodigo,
      metadatos: metaValues,
    });
  };

  return (
    <PageContainer className="space-y-3 sm:space-y-3.5">
      {/* Compact top command header */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="mt-0.5 size-8 shrink-0 rounded-lg"
            onClick={onBack}
            disabled={isSubmitting}
            aria-label="Volver a documentos"
            title="Volver a documentos"
          >
            <ArrowLeft className="size-4" />
          </Button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                {pageMeta.title}
              </h1>
              <Badge
                variant="secondary"
                className="h-5 px-2 font-mono text-[10px] font-medium"
              >
                {pageMeta.badge}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {pageMeta.subtitle}
            </p>
          </div>
        </div>

        {linkedNodeId && (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={handleOpenPreview}
            >
              <Eye className="size-3.5" />
              Vista previa
            </Button>
          </div>
        )}
      </div>

      {submitError && <ErrorAlert message={submitError} />}

      <form
        id="documento-page-form"
        onSubmit={form.handleSubmit(handleSubmitForm)}
        noValidate
        className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_330px]"
      >
        {/* Main form column */}
        <div className="min-w-0 space-y-3.5">
          {/* SECTION 1: Archivo adjunto / Archivo vinculado */}
          <Card className="gap-0 overflow-hidden border-border/80 py-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[10px] font-semibold text-primary">
                  1
                </span>
                <CardTitle className="text-xs font-semibold tracking-tight">
                  {isCreate ? "Archivo digital" : "Archivo en Alfresco"}
                </CardTitle>
              </div>
              {targetFolder && (
                <div className="flex min-w-0 items-center gap-1.5 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-800 dark:text-amber-300">
                  <FolderOpen className="size-3 shrink-0" />
                  <span className="max-w-[260px] truncate font-mono text-[10px]">
                    {targetFolder.displayPath}
                  </span>
                </div>
              )}
            </CardHeader>

            <CardContent className="p-3.5">
              {isCreate ? (
                <div className="space-y-1.5">
                  <input
                    ref={fileInputRef}
                    id="doc-file"
                    type="file"
                    className="sr-only"
                    disabled={isSubmitting}
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      applyFile(file);
                    }}
                  />

                  {!selectedFile ? (
                    <div
                      id="doc-file-dropzone"
                      role="button"
                      tabIndex={0}
                      onClick={() => !isSubmitting && fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (!isSubmitting) setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      className={cn(
                        "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        isDragging
                          ? "border-primary bg-primary/5"
                          : fileError
                            ? "border-destructive/70 bg-destructive/[0.03]"
                            : "border-border bg-muted/15 hover:border-primary/45 hover:bg-muted/35",
                        isSubmitting && "pointer-events-none opacity-60",
                      )}
                    >
                      <div className="flex size-9 items-center justify-center rounded-lg border border-border/80 bg-background text-primary shadow-2xs">
                        <Upload className="size-4" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium text-foreground">
                          Arrastra un archivo aquí o{" "}
                          <span className="text-primary underline underline-offset-2">
                            haz clic para seleccionar
                          </span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          PDF, Office, imágenes u otros formatos · Se sugerirá el
                          título automáticamente.
                        </p>
                      </div>
                    </div>
                  ) : (
                    (() => {
                      const FileIcon = selectedFileVisual!.icon;
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.04] px-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                                selectedFileVisual!.containerClass,
                              )}
                            >
                              <FileIcon className="size-4" />
                            </span>
                            <div className="min-w-0">
                              <p
                                className="truncate text-xs font-medium text-foreground"
                                title={selectedFile.name}
                              >
                                {selectedFile.name}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                <Badge
                                  variant="outline"
                                  className="h-4 px-1 font-mono text-[9px]"
                                >
                                  {selectedFileVisual!.extLabel}
                                </Badge>
                                <span className="tabular-nums">
                                  {formatBytes(selectedFile.size)}
                                </span>
                                {selectedFile.type && (
                                  <span className="hidden truncate sm:inline">
                                    · {selectedFile.type}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs"
                              disabled={isSubmitting}
                              onClick={() => fileInputRef.current?.click()}
                            >
                              Cambiar
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7 text-muted-foreground hover:text-destructive"
                              disabled={isSubmitting}
                              aria-label="Quitar archivo"
                              onClick={() => {
                                setSelectedFile(null);
                                if (fileInputRef.current) {
                                  fileInputRef.current.value = "";
                                }
                              }}
                            >
                              <X className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })()
                  )}

                  {fileError && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-destructive">
                      <AlertCircle className="size-3" />
                      {fileError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/75 bg-muted/20 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                        linkedFileVisual.containerClass,
                      )}
                    >
                      <LinkedIcon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="truncate text-xs font-medium text-foreground"
                          title={linkedFileName ?? linkedNodeId ?? ""}
                        >
                          {linkedFileName ?? `Nodo ${linkedNodeId}`}
                        </span>
                        {linkedVersion && (
                          <Badge
                            variant="outline"
                            className="h-4 px-1 font-mono text-[10px]"
                          >
                            v{linkedVersion}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        {typeof linkedSize === "number" && (
                          <span className="tabular-nums">
                            {formatBytes(linkedSize)}
                          </span>
                        )}
                        {linkedPath && (
                          <span
                            className="max-w-[380px] truncate font-mono text-[10px]"
                            title={linkedPath}
                          >
                            {linkedPath}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {linkedNodeId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1.5 px-2.5 text-xs"
                      onClick={handleOpenPreview}
                    >
                      <Eye className="size-3.5" />
                      Ver archivo
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* SECTION 2: Identificación y clasificación */}
          <Card className="gap-0 overflow-hidden border-border/80 py-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[10px] font-semibold text-primary">
                  2
                </span>
                <CardTitle className="text-xs font-semibold tracking-tight">
                  Identificación y clasificación
                </CardTitle>
              </div>
              {selectedCatalogTipo?.plazoRetencionAnios != null && (
                <Badge
                  variant="outline"
                  className="h-5 gap-1 px-2 text-[10px] font-normal text-muted-foreground"
                >
                  <Clock className="size-2.5" />
                  Retención: {selectedCatalogTipo.plazoRetencionAnios} año(s)
                </Badge>
              )}
            </CardHeader>

            <CardContent className="space-y-3 p-3.5">
              {/* Título */}
              <div className="space-y-1">
                <Label
                  htmlFor="doc-titulo"
                  className="text-xs font-medium text-foreground"
                >
                  Título documental
                  <span className="ml-0.5 text-destructive">*</span>
                </Label>
                <Input
                  id="doc-titulo"
                  placeholder="Ej. Resolución Administrativa N° 045/2026"
                  disabled={isSubmitting}
                  className={cn(
                    "h-8.5 text-xs",
                    form.formState.errors.titulo &&
                      "border-destructive focus-visible:ring-destructive",
                  )}
                  {...form.register("titulo")}
                />
                {form.formState.errors.titulo?.message && (
                  <p className="text-[11px] font-medium text-destructive">
                    {form.formState.errors.titulo.message}
                  </p>
                )}
              </div>

              {/* Tipo documental + Código / Estado */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-foreground">
                    Tipo documental
                  </Label>
                  <Controller
                    control={form.control}
                    name="tipoDocumental"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger className="h-8.5 w-full text-xs">
                          <SelectValue placeholder="Seleccionar tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE_VALUE}>
                            Sin especificar
                          </SelectItem>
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
                  {selectedCatalogTipo?.descripcion && (
                    <p className="truncate text-[10px] text-muted-foreground">
                      {selectedCatalogTipo.descripcion}
                    </p>
                  )}
                </div>

                {!isEdit ? (
                  <div className="space-y-1">
                    <Label
                      htmlFor="doc-codigo"
                      className="flex items-center gap-1 text-xs font-medium text-foreground"
                    >
                      <span>
                        {correlativoPreview?.hasSerie &&
                        correlativoPreview.autoAsignar
                          ? "Código (automático)"
                          : "Código documental"}
                      </span>
                      {manualCodigoBlocked && (
                        <Lock className="size-3 text-muted-foreground" />
                      )}
                    </Label>
                    <div className="flex gap-1.5">
                      <Input
                        id="doc-codigo"
                        placeholder={
                          correlativoPreview?.proximoCodigo ??
                          "Ej. RES-2026-0001"
                        }
                        disabled={isSubmitting || manualCodigoBlocked}
                        className="h-8.5 font-mono text-xs"
                        {...form.register("codigo")}
                      />
                      {!manualCodigoBlocked && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8.5 shrink-0 gap-1 px-2.5 text-xs"
                          disabled={
                            (!activeTipoCodigo &&
                              !correlativoPreview?.proximoCodigo) ||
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
                            <Sparkles className="size-3.5 text-primary" />
                          )}
                          <span className="hidden sm:inline">Sugerir</span>
                        </Button>
                      )}
                    </div>
                    {correlativoPreview?.hasSerie &&
                      correlativoPreview.proximoCodigo && (
                        <p className="text-[10px] text-muted-foreground">
                          {manualCodigoBlocked
                            ? "Asignación automática obligatoria: "
                            : correlativoPreview.autoAsignar
                              ? "Si queda vacío se asignará: "
                              : "Siguiente en serie: "}
                          <span className="font-mono font-medium text-foreground">
                            {correlativoPreview.proximoCodigo}
                          </span>
                        </p>
                      )}
                    {form.formState.errors.codigo?.message && (
                      <p className="text-[11px] font-medium text-destructive">
                        {form.formState.errors.codigo.message}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-foreground">
                      Estado documental
                    </Label>
                    <Controller
                      control={form.control}
                      name="estado"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isSubmitting}
                        >
                          <SelectTrigger className="h-8.5 w-full text-xs">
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
                  </div>
                )}
              </div>

              {/* Área + Expediente (cuando aplica) */}
              <div
                className={cn(
                  "grid gap-3",
                  !isEdit && !targetFolder ? "sm:grid-cols-2" : "sm:grid-cols-1",
                )}
              >
                <div className="space-y-1">
                  <Label
                    htmlFor="doc-area"
                    className="text-xs font-medium text-foreground"
                  >
                    Área / Gerencia
                  </Label>
                  <Input
                    id="doc-area"
                    placeholder="Ej. Gerencia Legal"
                    disabled={isSubmitting}
                    className="h-8.5 text-xs"
                    {...form.register("area")}
                  />
                  {form.formState.errors.area?.message && (
                    <p className="text-[11px] font-medium text-destructive">
                      {form.formState.errors.area.message}
                    </p>
                  )}
                </div>

                {!isEdit && !targetFolder && (
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-foreground">
                      Expediente asociado (opcional)
                    </Label>
                    <Controller
                      control={form.control}
                      name="expedienteId"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isSubmitting}
                        >
                          <SelectTrigger className="h-8.5 w-full text-xs">
                            <SelectValue placeholder="Sin expediente asociado" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>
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
                  </div>
                )}
              </div>

              {/* Confidencialidad — selector visual compacto */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Shield className="size-3.5 text-muted-foreground" />
                  Nivel de confidencialidad
                </Label>
                <Controller
                  control={form.control}
                  name="confidencialidad"
                  render={({ field }) => (
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {DOCUMENTO_CONFIDENCIALIDADES.map((nivel) => {
                        const isSelected = field.value === nivel;
                        const style = CONFIDENCIALIDAD_STYLES[nivel];
                        return (
                          <button
                            key={nivel}
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => field.onChange(nivel)}
                            className={cn(
                              "flex h-8 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-all",
                              isSelected
                                ? style.active
                                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                              isSubmitting && "cursor-not-allowed opacity-60",
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 shrink-0 rounded-full",
                                style.dot,
                              )}
                            />
                            <span className="truncate">
                              {DOCUMENTO_CONFIDENCIALIDAD_LABELS[nivel]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              {/* Descripción */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="doc-descripcion"
                    className="text-xs font-medium text-foreground"
                  >
                    Descripción / Resumen
                  </Label>
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {(watchedDescripcion ?? "").length}/2000
                  </span>
                </div>
                <textarea
                  id="doc-descripcion"
                  rows={2}
                  disabled={isSubmitting}
                  placeholder="Notas breves, resumen ejecutivo o referencias del documento..."
                  className={cn(
                    "flex w-full resize-y rounded-md border bg-background px-2.5 py-1.5 text-xs shadow-2xs transition-colors placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
                    form.formState.errors.descripcion
                      ? "border-destructive focus-visible:ring-destructive"
                      : "border-input",
                  )}
                  {...form.register("descripcion")}
                />
                {form.formState.errors.descripcion?.message && (
                  <p className="text-[11px] font-medium text-destructive">
                    {form.formState.errors.descripcion.message}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* SECTION 3: Metadatos dinámicos */}
          <Card className="gap-0 overflow-hidden border-border/80 py-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 font-mono text-[10px] font-semibold text-primary">
                  3
                </span>
                <CardTitle className="text-xs font-semibold tracking-tight">
                  Metadatos dinámicos
                </CardTitle>
              </div>
              {selectedCatalogTipo && (
                <Badge
                  variant="outline"
                  className="h-5 px-2 text-[10px] font-normal"
                >
                  {selectedCatalogTipo.nombre}
                </Badge>
              )}
            </CardHeader>

            <CardContent className="p-3.5">
              <DynamicMetadatosFields
                campos={metadatosCampos}
                values={metaValues}
                errors={metaErrors}
                disabled={isSubmitting}
                isLoading={metadatosQuery.isLoading}
                isFetching={metadatosQuery.isFetching}
                selectedTipoLabel={
                  selectedCatalogTipo?.nombre ?? activeTipoCodigo ?? null
                }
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
            </CardContent>
          </Card>
        </div>

        {/* Sticky right summary & live validation column */}
        <aside className="space-y-3 lg:sticky lg:top-18">
          <Card className="gap-0 overflow-hidden border-border/80 py-0">
            <CardHeader className="border-b border-border/70 bg-muted/25 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-1.5 text-xs font-semibold">
                  <Layers className="size-3.5 text-primary" />
                  Resumen de ficha
                </CardTitle>
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 px-1.5 font-mono text-[10px] tabular-nums",
                    allChecksDone
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "text-muted-foreground",
                  )}
                >
                  {completedChecks}/{checklist.length}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 p-3.5 text-xs">
              {/* Live metadata summary rows */}
              <dl className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <dt className="shrink-0 text-[11px] text-muted-foreground">
                    Destino
                  </dt>
                  <dd className="min-w-0 text-right font-medium text-foreground">
                    {targetFolder ? (
                      <span
                        className="block truncate font-mono text-[11px]"
                        title={targetFolder.displayPath}
                      >
                        {targetFolder.folderName}
                      </span>
                    ) : selectedExpediente ? (
                      <span
                        className="block truncate text-[11px]"
                        title={`${selectedExpediente.codigo} — ${selectedExpediente.titulo}`}
                      >
                        {selectedExpediente.codigo}
                      </span>
                    ) : isEdit && documento?.expediente ? (
                      <span className="block truncate text-[11px]">
                        {documento.expediente.codigo}
                      </span>
                    ) : (
                      <span className="text-[11px] font-normal text-muted-foreground">
                        Repositorio general
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="shrink-0 text-[11px] text-muted-foreground">
                    Tipo
                  </dt>
                  <dd className="truncate font-medium text-foreground">
                    {selectedCatalogTipo?.nombre ??
                      activeTipoCodigo ?? (
                        <span className="font-normal text-muted-foreground">
                          Sin especificar
                        </span>
                      )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="shrink-0 text-[11px] text-muted-foreground">
                    Código
                  </dt>
                  <dd className="truncate font-mono text-[11px] text-foreground">
                    {isEdit
                      ? documento?.codigo || "—"
                      : manualCodigoBlocked
                        ? (correlativoPreview?.proximoCodigo ?? "Automático")
                        : watchedCodigo?.trim() ||
                          (correlativoPreview?.autoAsignar &&
                          correlativoPreview.proximoCodigo
                            ? `${correlativoPreview.proximoCodigo} (auto)`
                            : "Opcional")}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="shrink-0 text-[11px] text-muted-foreground">
                    Área
                  </dt>
                  <dd className="truncate text-[11px] text-foreground">
                    {watchedArea?.trim() || (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="shrink-0 text-[11px] text-muted-foreground">
                    Acceso
                  </dt>
                  <dd>
                    {watchedConfidencialidad &&
                    watchedConfidencialidad !== NONE_VALUE ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 gap-1 px-1.5 text-[10px]",
                          CONFIDENCIALIDAD_STYLES[
                            watchedConfidencialidad as DocumentoConfidencialidad
                          ]?.active,
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            CONFIDENCIALIDAD_STYLES[
                              watchedConfidencialidad as DocumentoConfidencialidad
                            ]?.dot,
                          )}
                        />
                        {
                          DOCUMENTO_CONFIDENCIALIDAD_LABELS[
                            watchedConfidencialidad as DocumentoConfidencialidad
                          ]
                        }
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">—</span>
                    )}
                  </dd>
                </div>

                {isEdit && watchedEstado && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="shrink-0 text-[11px] text-muted-foreground">
                      Estado
                    </dt>
                    <dd>
                      <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                        {DOCUMENTO_ESTADO_LABELS[watchedEstado]}
                      </Badge>
                    </dd>
                  </div>
                )}

                {selectedCatalogTipo &&
                  (selectedCatalogTipo.plazoRetencionAnios != null ||
                    selectedCatalogTipo.disposicionFinal) && (
                    <div className="rounded-md border border-border/70 bg-muted/30 px-2.5 py-2 text-[11px]">
                      <div className="font-medium text-foreground">
                        Política de retención
                      </div>
                      <div className="mt-0.5 text-muted-foreground">
                        {selectedCatalogTipo.plazoRetencionAnios != null
                          ? `${selectedCatalogTipo.plazoRetencionAnios} año(s)`
                          : "Sin plazo"}
                        {selectedCatalogTipo.disposicionFinal
                          ? ` · ${DISPOSICION_FINAL_LABELS[selectedCatalogTipo.disposicionFinal]}`
                          : ""}
                      </div>
                    </div>
                  )}
              </dl>

              <Separator />

              {/* Checklist de obligatorios */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Campos obligatorios
                </div>
                <ul className="space-y-1">
                  {checklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => focusElementById(item.id)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[11px] transition-colors hover:bg-muted/60",
                          item.done
                            ? "text-muted-foreground"
                            : "font-medium text-foreground",
                        )}
                      >
                        {item.done ? (
                          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="size-3.5 shrink-0 text-amber-500" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <Separator />

              {/* Sticky submit CTA */}
              <div className="flex flex-col gap-1.5">
                <Button
                  type="submit"
                  size="sm"
                  className="h-8.5 w-full gap-1.5 text-xs"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <SubmitIcon className="size-3.5" />
                  )}
                  {pageMeta.submitLabel}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7.5 w-full text-xs text-muted-foreground"
                  onClick={onBack}
                  disabled={isSubmitting}
                >
                  Cancelar y volver
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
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
      return (
        <PageContainer className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-72" />
            </div>
          </div>
          <div className="grid gap-3.5 lg:grid-cols-[minmax(0,1fr)_310px]">
            <div className="space-y-3.5">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-64 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        </PageContainer>
      );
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
