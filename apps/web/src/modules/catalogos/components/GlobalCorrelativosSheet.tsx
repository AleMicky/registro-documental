import {
  Calendar,
  Check,
  Copy,
  FileText,
  FolderKanban,
  Hash,
  Infinity as InfinityIcon,
  Plus,
  RotateCw,
  Trash2,
} from "lucide-react";
import { useCallback, useState } from "react";
import { ConfirmDialog, EmptyState } from "@/components/common";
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
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreateCorrelativoSerieMutation,
  useDeleteCorrelativoSerieMutation,
  useUpdateCorrelativoSerieMutation,
} from "../hooks/useCorrelativos";
import type { CorrelativoSerieFormValues } from "../schemas/correlativos.schema";
import {
  type CatCorrelativoSerie,
  CORRELATIVO_REINICIO_LABELS,
  type CorrelativoEntidad,
} from "../types/correlativos.types";
import { CatalogStatusBadge } from "./CatalogosUi";
import { AjustarContadorDialog, CorrelativoSerieForm } from "./CorrelativoForms";

interface GlobalCorrelativosSheetProps {
  open: boolean;
  expedienteSerie: CatCorrelativoSerie | null;
  documentoGenericSerie: CatCorrelativoSerie | null;
  onOpenChange: (open: boolean) => void;
}

function GlobalSeriePanel({
  entidad,
  serie,
  defaultNombre,
  defaultPrefijo,
  emptyTitle,
  emptyDescription,
  onAdjust,
  onDelete,
}: {
  entidad: CorrelativoEntidad;
  serie: CatCorrelativoSerie | null;
  defaultNombre: string;
  defaultPrefijo: string;
  emptyTitle: string;
  emptyDescription: string;
  onAdjust: (serie: CatCorrelativoSerie) => void;
  onDelete: (serie: CatCorrelativoSerie) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const createMutation = useCreateCorrelativoSerieMutation();
  const updateMutation = useUpdateCorrelativoSerieMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleCopy = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Código copiado", code);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("No se pudo copiar");
    }
  }, []);

  const handleSubmit = (values: CorrelativoSerieFormValues) => {
    setFormError(null);
    const numeroInicial = Number(values.numeroInicial) || 1;

    if (serie) {
      updateMutation.mutate(
        {
          id: serie.id,
          payload: {
            nombre: values.nombre,
            tipoDocumentalId: null,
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
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    } else {
      createMutation.mutate(
        {
          nombre: values.nombre,
          entidad,
          tipoDocumentalId: null,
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
            setCreating(false);
            toast.success("Serie correlativa creada", values.nombre);
          },
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    }
  };

  if (!serie && !creating) {
    return (
      <EmptyState
        icon={<Hash className="size-6" />}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => {
              setFormError(null);
              setCreating(true);
            }}
          >
            <Plus className="size-3.5" />
            Configurar serie
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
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
                onClick={() => void handleCopy(serie.proximoCodigo)}
                title="Copiar próximo código"
                className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {copied ? (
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
                  : CORRELATIVO_REINICIO_LABELS[serie.reinicio]}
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
              onClick={() => onAdjust(serie)}
            >
              <RotateCw className="size-3.5" />
              Ajustar contador
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7.5 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(serie)}
              title="Eliminar serie"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      <CorrelativoSerieForm
        key={`${entidad}-${serie?.id ?? "new"}-${serie?.updatedAt ?? ""}`}
        serie={serie}
        lockedEntidad={entidad}
        lockedTipo={null}
        defaultNombre={defaultNombre}
        defaultPrefijo={defaultPrefijo}
        isSubmitting={isSubmitting}
        errorMessage={formError}
        onCancel={!serie ? () => setCreating(false) : undefined}
        submitLabel={serie ? "Guardar serie" : "Crear serie"}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export function GlobalCorrelativosSheet({
  open,
  expedienteSerie,
  documentoGenericSerie,
  onOpenChange,
}: GlobalCorrelativosSheetProps) {
  const [activeSubTab, setActiveSubTab] = useState<"expediente" | "documento">(
    "expediente",
  );
  const [adjusting, setAdjusting] = useState<CatCorrelativoSerie | null>(null);
  const [deleting, setDeleting] = useState<CatCorrelativoSerie | null>(null);

  const deleteMutation = useDeleteCorrelativoSerieMutation();

  const handleDelete = () => {
    if (!deleting) return;
    const targetName = deleting.nombre;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Serie eliminada", targetName);
        setDeleting(null);
      },
      onError: (err) => {
        toast.error("Error al eliminar serie", getApiErrorMessage(err));
        setDeleting(null);
      },
    });
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-[95vw] flex-col gap-0 p-0 sm:max-w-2xl"
        >
          <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12">
            <div className="flex items-center gap-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <Hash className="size-4" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-base">
                  Correlativos globales
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Series atómicas transversales para Expedientes y respaldo
                  genérico de Documentos sin serie específica.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <Tabs
            value={activeSubTab}
            onValueChange={(v) =>
              setActiveSubTab(v as "expediente" | "documento")
            }
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="border-b border-border/60 bg-muted/20 px-5 py-2.5">
              <TabsList className="h-8 gap-0.5 rounded-lg bg-muted/70 p-0.5">
                <TabsTrigger
                  value="expediente"
                  className="gap-1.5 px-3 text-xs"
                >
                  <FolderKanban className="size-3.5" />
                  <span>Expedientes</span>
                  {expedienteSerie && (
                    <span className="rounded bg-background/80 px-1 font-mono text-[10px] text-muted-foreground">
                      {expedienteSerie.prefijo}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="documento" className="gap-1.5 px-3 text-xs">
                  <FileText className="size-3.5" />
                  <span>Documentos (genérica)</span>
                  {documentoGenericSerie && (
                    <span className="rounded bg-background/80 px-1 font-mono text-[10px] text-muted-foreground">
                      {documentoGenericSerie.prefijo}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <TabsContent value="expediente" className="mt-0">
                <GlobalSeriePanel
                  entidad="EXPEDIENTE"
                  serie={expedienteSerie}
                  defaultNombre="Expedientes Institucionales"
                  defaultPrefijo="EXP"
                  emptyTitle="Sin serie correlativa de expedientes"
                  emptyDescription="Configura una serie para asignar códigos automáticos al crear nuevos expedientes."
                  onAdjust={setAdjusting}
                  onDelete={setDeleting}
                />
              </TabsContent>

              <TabsContent value="documento" className="mt-0">
                <GlobalSeriePanel
                  entidad="DOCUMENTO"
                  serie={documentoGenericSerie}
                  defaultNombre="Correlativo General de Documentos"
                  defaultPrefijo="DOC"
                  emptyTitle="Sin serie genérica de documentos"
                  emptyDescription="Se usa como respaldo cuando un documento no tiene tipo documental o su tipo aún no tiene serie propia."
                  onAdjust={setAdjusting}
                  onDelete={setDeleting}
                />
              </TabsContent>
            </div>
          </Tabs>
        </SheetContent>
      </Sheet>

      <AjustarContadorDialog
        serie={adjusting}
        onClose={() => setAdjusting(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        title="Eliminar serie correlativa"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}"? Los códigos ya emitidos no se verán afectados.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </>
  );
}
