import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  FileType,
  Globe,
  Hash,
  Infinity as InfinityIcon,
  Pencil,
  Plus,
  Power,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  ActionIconButton,
  ConfirmDialog,
  EmptyState,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreateCorrelativoSerieMutation,
  useDeleteCorrelativoSerieMutation,
  useUpdateCorrelativoSerieMutation,
} from "../hooks/useCorrelativos";
import {
  useDeleteMetadatoCampoMutation,
  useUpdateMetadatoCampoMutation,
} from "../hooks/useMetadatos";
import { useUpdateTipoDocumentalMutation } from "../hooks/useTiposDocumentales";
import type { CorrelativoSerieFormValues } from "../schemas/correlativos.schema";
import type { TipoDocumentalFormValues } from "../schemas/tipos-documentales.schema";
import {
  type CatCorrelativoSerie,
  CORRELATIVO_REINICIO_LABELS,
} from "../types/correlativos.types";
import {
  type CatMetadatoCampo,
  METADATO_TIPO_DATO_LABELS,
} from "../types/metadatos.types";
import type {
  CatTipoDocumental,
  DisposicionFinal,
} from "../types/tipos-documentales.types";
import { CatalogStatusBadge, FormSection } from "./CatalogosUi";
import { AjustarContadorDialog, CorrelativoSerieForm } from "./CorrelativoForms";
import { METADATO_TIPO_DATO_ICONS } from "./metadatos.icons";
import { MetadatoCampoFormDialog } from "./MetadatoCampoFormDialog";
import { TipoDocumentalForm } from "./TipoDocumentalForm";

export type TipoConfigSubTab = "general" | "metadatos" | "correlativo";

interface TipoConfigSheetProps {
  tipo: CatTipoDocumental | null;
  activeSubTab: TipoConfigSubTab;
  metadatosPropios: CatMetadatoCampo[];
  metadatosGlobales: CatMetadatoCampo[];
  serie: CatCorrelativoSerie | null;
  documentoGenericSerie: CatCorrelativoSerie | null;
  onSubTabChange: (tab: TipoConfigSubTab) => void;
  onClose: () => void;
  onOpenGlobalMetadatos: () => void;
}

export function TipoConfigSheet({
  tipo,
  activeSubTab,
  metadatosPropios,
  metadatosGlobales,
  serie,
  documentoGenericSerie,
  onSubTabChange,
  onClose,
  onOpenGlobalMetadatos,
}: TipoConfigSheetProps) {
  const [tipoError, setTipoError] = useState<string | null>(null);
  const [metaDialogOpen, setMetaDialogOpen] = useState(false);
  const [editingMeta, setEditingMeta] = useState<CatMetadatoCampo | null>(null);
  const [deletingMeta, setDeletingMeta] = useState<CatMetadatoCampo | null>(
    null,
  );
  const [togglingMetaId, setTogglingMetaId] = useState<string | null>(null);

  const [creatingSerie, setCreatingSerie] = useState(false);
  const [serieError, setSerieError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [adjustingSerie, setAdjustingSerie] =
    useState<CatCorrelativoSerie | null>(null);
  const [deletingSerie, setDeletingSerie] =
    useState<CatCorrelativoSerie | null>(null);

  const updateTipoMutation = useUpdateTipoDocumentalMutation();
  const updateMetaMutation = useUpdateMetadatoCampoMutation();
  const deleteMetaMutation = useDeleteMetadatoCampoMutation();
  const createSerieMutation = useCreateCorrelativoSerieMutation();
  const updateSerieMutation = useUpdateCorrelativoSerieMutation();
  const deleteSerieMutation = useDeleteCorrelativoSerieMutation();

  const sortedPropios = useMemo(
    () =>
      [...metadatosPropios].sort(
        (a, b) => a.orden - b.orden || a.etiqueta.localeCompare(b.etiqueta),
      ),
    [metadatosPropios],
  );

  const activeGlobales = useMemo(
    () =>
      [...metadatosGlobales]
        .filter((g) => g.activo)
        .sort(
          (a, b) => a.orden - b.orden || a.etiqueta.localeCompare(b.etiqueta),
        ),
    [metadatosGlobales],
  );

  const globalClaveSet = useMemo(
    () => new Set(activeGlobales.map((g) => g.clave)),
    [activeGlobales],
  );

  const ownClaveSet = useMemo(
    () => new Set(sortedPropios.filter((c) => c.activo).map((c) => c.clave)),
    [sortedPropios],
  );

  const handleTipoSubmit = (values: TipoDocumentalFormValues) => {
    if (!tipo) return;
    setTipoError(null);
    const plazo = values.plazoRetencionAnios
      ? Number(values.plazoRetencionAnios)
      : null;
    const disposicion: DisposicionFinal | null =
      values.disposicionFinal === "NONE" ? null : values.disposicionFinal;

    updateTipoMutation.mutate(
      {
        id: tipo.id,
        payload: {
          nombre: values.nombre,
          prefijoCodigo: values.prefijoCodigo
            ? values.prefijoCodigo.toUpperCase()
            : "",
          descripcion: values.descripcion,
          plazoRetencionAnios: plazo,
          disposicionFinal: disposicion,
          activo: values.activo,
        },
      },
      {
        onSuccess: () => {
          toast.success("Tipo actualizado", values.nombre);
        },
        onError: (err) => setTipoError(getApiErrorMessage(err)),
      },
    );
  };

  const handleToggleMetaActive = useCallback(
    (campo: CatMetadatoCampo) => {
      setTogglingMetaId(campo.id);
      const nextActive = !campo.activo;
      updateMetaMutation.mutate(
        { id: campo.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Metadato activado" : "Metadato desactivado",
              campo.etiqueta,
            );
          },
          onError: (err) => {
            toast.error("No se pudo actualizar", getApiErrorMessage(err));
          },
          onSettled: () => setTogglingMetaId(null),
        },
      );
    },
    [updateMetaMutation],
  );

  const handleDeleteMeta = () => {
    if (!deletingMeta) return;
    const targetLabel = deletingMeta.etiqueta;
    deleteMetaMutation.mutate(deletingMeta.id, {
      onSuccess: () => {
        toast.success("Metadato eliminado", targetLabel);
        setDeletingMeta(null);
      },
      onError: (err) => {
        toast.error("Error al eliminar metadato", getApiErrorMessage(err));
        setDeletingMeta(null);
      },
    });
  };

  const handleCopyCode = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.success("Código copiado", code);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      toast.error("No se pudo copiar");
    }
  }, []);

  const handleSerieSubmit = (values: CorrelativoSerieFormValues) => {
    if (!tipo) return;
    setSerieError(null);
    const numeroInicial = Number(values.numeroInicial) || 1;

    if (serie) {
      updateSerieMutation.mutate(
        {
          id: serie.id,
          payload: {
            nombre: values.nombre,
            tipoDocumentalId: tipo.id,
            prefijo: values.prefijo.toUpperCase(),
            formato: values.formato,
            reinicio: values.reinicio,
            numeroInicial,
            autoAsignar: values.autoAsignar,
            permitirManual: values.permitirManual,
            activo: values.activo,
          },
        },
        {
          onSuccess: () => {
            toast.success("Serie correlativa actualizada", values.nombre);
          },
          onError: (err) => setSerieError(getApiErrorMessage(err)),
        },
      );
    } else {
      createSerieMutation.mutate(
        {
          nombre: values.nombre,
          entidad: "DOCUMENTO",
          tipoDocumentalId: tipo.id,
          prefijo: values.prefijo.toUpperCase(),
          formato: values.formato,
          reinicio: values.reinicio,
          numeroInicial,
          autoAsignar: values.autoAsignar,
          permitirManual: values.permitirManual,
          activo: values.activo,
        },
        {
          onSuccess: () => {
            setCreatingSerie(false);
            toast.success("Serie correlativa creada", values.nombre);
          },
          onError: (err) => setSerieError(getApiErrorMessage(err)),
        },
      );
    }
  };

  const handleDeleteSerie = () => {
    if (!deletingSerie) return;
    const targetName = deletingSerie.nombre;
    deleteSerieMutation.mutate(deletingSerie.id, {
      onSuccess: () => {
        toast.success("Serie eliminada", targetName);
        setDeletingSerie(null);
        setCreatingSerie(false);
      },
      onError: (err) => {
        toast.error("Error al eliminar serie", getApiErrorMessage(err));
        setDeletingSerie(null);
      },
    });
  };

  const isSerieSubmitting =
    createSerieMutation.isPending || updateSerieMutation.isPending;

  return (
    <>
      <Sheet
        open={Boolean(tipo)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setTipoError(null);
            setSerieError(null);
            setCreatingSerie(false);
            onClose();
          }
        }}
      >
        <SheetContent
          side="right"
          className="flex w-[95vw] flex-col gap-0 p-0 sm:max-w-2xl"
        >
          {tipo && (
            <>
              <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12">
                <div className="flex items-start gap-2.5">
                  <div
                    className={
                      tipo.activo
                        ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400"
                        : "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                    }
                  >
                    <FileType className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SheetTitle className="text-base">
                        {tipo.nombre}
                      </SheetTitle>
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {tipo.codigo}
                      </code>
                      <CatalogStatusBadge active={tipo.activo} />
                    </div>
                    <SheetDescription className="text-xs">
                      {tipo.descripcion ||
                        "Configura retención, metadatos dinámicos y numeración correlativa para este tipo documental."}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <Tabs
                value={activeSubTab}
                onValueChange={(v) => {
                  setTipoError(null);
                  setSerieError(null);
                  onSubTabChange(v as TipoConfigSubTab);
                }}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="border-b border-border/60 bg-muted/20 px-5 py-2.5">
                  <TabsList className="h-8 gap-0.5 rounded-lg bg-muted/70 p-0.5">
                    <TabsTrigger
                      value="general"
                      className="gap-1.5 px-3 text-xs"
                    >
                      <FileType className="size-3.5" />
                      <span>General y Retención</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="metadatos"
                      className="gap-1.5 px-3 text-xs"
                    >
                      <SlidersHorizontal className="size-3.5" />
                      <span>Metadatos</span>
                      <span className="rounded-full bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                        {sortedPropios.length}
                      </span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="correlativo"
                      className="gap-1.5 px-3 text-xs"
                    >
                      <Hash className="size-3.5" />
                      <span>Correlativo</span>
                      {serie && (
                        <span className="rounded bg-background/80 px-1 font-mono text-[10px] text-muted-foreground">
                          {serie.prefijo}
                        </span>
                      )}
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4">
                  {/* SUB-TAB 1: GENERAL Y RETENCIÓN */}
                  <TabsContent value="general" className="mt-0">
                    <TipoDocumentalForm
                      key={`${tipo.id}-${tipo.updatedAt}`}
                      tipo={tipo}
                      isSubmitting={updateTipoMutation.isPending}
                      errorMessage={tipoError}
                      inDialog={false}
                      onSubmit={handleTipoSubmit}
                    />
                  </TabsContent>

                  {/* SUB-TAB 2: METADATOS */}
                  <TabsContent value="metadatos" className="mt-0 space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-semibold text-foreground">
                            Metadatos específicos de {tipo.nombre}
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            Solo se solicitan cuando el documento es de este
                            tipo.
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="h-7.5 gap-1.5 px-2.5 text-xs"
                          onClick={() => {
                            setEditingMeta(null);
                            setMetaDialogOpen(true);
                          }}
                        >
                          <Plus className="size-3.5" />
                          Nuevo metadato
                        </Button>
                      </div>

                      {sortedPropios.length === 0 ? (
                        <EmptyState
                          icon={<SlidersHorizontal className="size-5" />}
                          title="Sin metadatos específicos"
                          description={`Agrega campos propios para "${tipo.nombre}" (ej. N° de documento, fecha o monto).`}
                          action={
                            <Button
                              type="button"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => {
                                setEditingMeta(null);
                                setMetaDialogOpen(true);
                              }}
                            >
                              <Plus className="mr-1.5 size-3.5" />
                              Agregar primer metadato
                            </Button>
                          }
                        />
                      ) : (
                        <div className="space-y-2">
                          {sortedPropios.map((campo) => {
                            const Icon =
                              METADATO_TIPO_DATO_ICONS[campo.tipoDato];
                            const isToggling = togglingMetaId === campo.id;
                            const overridesGlobal = globalClaveSet.has(
                              campo.clave,
                            );

                            return (
                              <div
                                key={campo.id}
                                className="flex items-start justify-between gap-3 rounded-lg border border-border/80 bg-background px-3 py-2.5 transition-colors hover:bg-muted/20"
                              >
                                <div className="flex min-w-0 items-start gap-2.5">
                                  <div
                                    className={
                                      campo.activo
                                        ? "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-violet-500/12 text-violet-600 dark:text-violet-400"
                                        : "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                                    }
                                  >
                                    <Icon className="size-3.5" />
                                  </div>

                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                                        #{campo.orden}
                                      </span>
                                      <span className="text-xs font-semibold text-foreground">
                                        {campo.etiqueta}
                                      </span>
                                      <code className="rounded bg-muted/70 px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
                                        {campo.clave}
                                      </code>
                                      <CatalogStatusBadge
                                        active={campo.activo}
                                      />
                                      {overridesGlobal && campo.activo && (
                                        <Badge
                                          variant="outline"
                                          className="h-4.5 border-amber-500/35 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                                        >
                                          Sobreescribe global
                                        </Badge>
                                      )}
                                    </div>

                                    {campo.descripcion && (
                                      <p className="text-[11px] text-muted-foreground">
                                        {campo.descripcion}
                                      </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                      <span className="text-[11px] text-muted-foreground">
                                        {
                                          METADATO_TIPO_DATO_LABELS[
                                            campo.tipoDato
                                          ]
                                        }
                                      </span>
                                      {campo.tipoDato === "SELECCION" &&
                                        campo.opciones.length > 0 && (
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <button
                                                type="button"
                                                className="inline-flex cursor-help items-center rounded bg-muted px-1.5 py-0.2 text-[10px] font-medium text-muted-foreground hover:text-foreground"
                                              >
                                                {campo.opciones.length} op.
                                              </button>
                                            </TooltipTrigger>
                                            <TooltipContent className="max-w-xs">
                                              <p className="text-[11px]">
                                                {campo.opciones.join(" · ")}
                                              </p>
                                            </TooltipContent>
                                          </Tooltip>
                                        )}
                                      {campo.obligatorio && (
                                        <Badge
                                          variant="outline"
                                          className="h-4.5 border-destructive/30 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
                                        >
                                          Req.
                                        </Badge>
                                      )}
                                      {campo.filtrable && (
                                        <Badge
                                          variant="outline"
                                          className="h-4.5 border-sky-500/30 bg-sky-500/10 px-1.5 text-[10px] font-medium text-sky-700 dark:text-sky-400"
                                        >
                                          Filtro
                                        </Badge>
                                      )}
                                      {campo.visibleEnTabla && (
                                        <Badge
                                          variant="secondary"
                                          className="h-4.5 px-1.5 text-[10px] font-medium"
                                        >
                                          Tabla
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-0.5 [&_button]:size-7">
                                  <ActionIconButton
                                    label={
                                      campo.activo
                                        ? "Desactivar metadato"
                                        : "Activar metadato"
                                    }
                                    icon={<Power className="size-3.5" />}
                                    loading={isToggling}
                                    disabled={
                                      Boolean(togglingMetaId) && !isToggling
                                    }
                                    onClick={() =>
                                      handleToggleMetaActive(campo)
                                    }
                                  />
                                  <ActionIconButton
                                    label="Editar metadato"
                                    icon={<Pencil className="size-3.5" />}
                                    onClick={() => {
                                      setEditingMeta(campo);
                                      setMetaDialogOpen(true);
                                    }}
                                  />
                                  <ActionIconButton
                                    label="Eliminar metadato"
                                    icon={<Trash2 className="size-3.5" />}
                                    destructive
                                    onClick={() => setDeletingMeta(campo)}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Metadatos globales heredados */}
                    <FormSection
                      title="Metadatos globales heredados"
                      description="Se aplican automáticamente a este tipo junto con sus campos propios."
                    >
                      <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                        {activeGlobales.length === 0 ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>No hay metadatos globales activos.</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 px-2 text-[11px]"
                              onClick={onOpenGlobalMetadatos}
                            >
                              <Globe className="size-3" />
                              Configurar globales
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              {activeGlobales.map((g) => {
                                const isOverridden = ownClaveSet.has(g.clave);
                                return (
                                  <Badge
                                    key={g.id}
                                    variant="outline"
                                    className={
                                      isOverridden
                                        ? "h-6 gap-1 bg-background/60 px-2 text-[11px] font-normal text-muted-foreground line-through"
                                        : "h-6 gap-1 bg-background px-2 text-[11px] font-normal"
                                    }
                                    title={
                                      isOverridden
                                        ? "Reemplazado por un campo propio con la misma clave"
                                        : `${METADATO_TIPO_DATO_LABELS[g.tipoDato]} (${g.clave})`
                                    }
                                  >
                                    <Globe className="size-3 text-violet-500" />
                                    <span>{g.etiqueta}</span>
                                    <span className="font-mono text-[10px] text-muted-foreground">
                                      {g.clave}
                                    </span>
                                  </Badge>
                                );
                              })}
                            </div>
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6.5 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                                onClick={onOpenGlobalMetadatos}
                              >
                                <span>Gestionar metadatos globales</span>
                                <ExternalLink className="size-3" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </FormSection>
                  </TabsContent>

                  {/* SUB-TAB 3: CORRELATIVO */}
                  <TabsContent value="correlativo" className="mt-0 space-y-4">
                    {!serie && !creatingSerie ? (
                      <EmptyState
                        icon={<Hash className="size-6" />}
                        title="Sin serie correlativa propia"
                        description={
                          documentoGenericSerie && documentoGenericSerie.activo
                            ? `Actualmente usa la serie genérica (${documentoGenericSerie.proximoCodigo}). Puedes crear una serie dedicada para "${tipo.nombre}".`
                            : `Los documentos de tipo "${tipo.nombre}" usan el prefijo base${tipo.prefijoCodigo ? ` (${tipo.prefijoCodigo})` : ""} o código manual. Configura una serie atómica dedicada.`
                        }
                        action={
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 gap-1.5 text-xs"
                            onClick={() => {
                              setSerieError(null);
                              setCreatingSerie(true);
                            }}
                          >
                            <Plus className="size-3.5" />
                            Configurar serie para {tipo.nombre}
                          </Button>
                        }
                      />
                    ) : (
                      <>
                        {serie && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/25 p-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-medium text-muted-foreground">
                                  Próximo código:
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="h-5 border border-primary/20 bg-background px-2 font-mono text-xs font-semibold"
                                >
                                  {serie.proximoCodigo}
                                </Badge>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyCode(serie.proximoCodigo)
                                  }
                                  title="Copiar próximo código"
                                  className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                  {copiedCode ? (
                                    <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                                  ) : (
                                    <Copy className="size-3" />
                                  )}
                                </button>
                                <CatalogStatusBadge
                                  active={serie.activo}
                                  activeLabel="Activa"
                                  inactiveLabel="Inactiva"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                  {serie.reinicio === "ANUAL" ? (
                                    <Calendar className="size-3" />
                                  ) : (
                                    <InfinityIcon className="size-3" />
                                  )}
                                  {serie.reinicio === "ANUAL"
                                    ? `Anual (${serie.periodoActual})`
                                    : CORRELATIVO_REINICIO_LABELS[
                                        serie.reinicio
                                      ]}
                                </span>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Último emitido: {serie.ultimoNumero}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7.5 gap-1.5 px-2.5 text-xs"
                                onClick={() => setAdjustingSerie(serie)}
                              >
                                <RotateCw className="size-3.5" />
                                Ajustar contador
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7.5 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeletingSerie(serie)}
                                title="Eliminar serie"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        )}

                        <CorrelativoSerieForm
                          key={`${tipo.id}-${serie?.id ?? "new"}-${serie?.updatedAt ?? ""}`}
                          serie={serie}
                          lockedEntidad="DOCUMENTO"
                          lockedTipo={tipo}
                          defaultNombre={`Correlativo ${tipo.nombre}`}
                          defaultPrefijo={
                            tipo.prefijoCodigo || tipo.codigo.slice(0, 4)
                          }
                          isSubmitting={isSerieSubmitting}
                          errorMessage={serieError}
                          onCancel={
                            !serie ? () => setCreatingSerie(false) : undefined
                          }
                          submitLabel={serie ? "Guardar serie" : "Crear serie"}
                          onSubmit={handleSerieSubmit}
                        />
                      </>
                    )}
                  </TabsContent>
                </div>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>

      {tipo && (
        <MetadatoCampoFormDialog
          open={metaDialogOpen}
          campo={editingMeta}
          lockedScope={{ mode: "tipo", tipo }}
          onClose={() => setMetaDialogOpen(false)}
        />
      )}

      <AjustarContadorDialog
        serie={adjustingSerie}
        onClose={() => setAdjustingSerie(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingMeta)}
        onCancel={() => setDeletingMeta(null)}
        title="Eliminar campo de metadato"
        description={
          deletingMeta
            ? `¿Seguro que deseas eliminar "${deletingMeta.etiqueta}" (${deletingMeta.clave})? Los valores ya guardados se conservarán.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMetaMutation.isPending}
        onConfirm={handleDeleteMeta}
      />

      <ConfirmDialog
        open={Boolean(deletingSerie)}
        onCancel={() => setDeletingSerie(null)}
        title="Eliminar serie correlativa"
        description={
          deletingSerie
            ? `¿Eliminar "${deletingSerie.nombre}"? Los códigos ya emitidos no se verán afectados.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteSerieMutation.isPending}
        onConfirm={handleDeleteSerie}
      />
    </>
  );
}
