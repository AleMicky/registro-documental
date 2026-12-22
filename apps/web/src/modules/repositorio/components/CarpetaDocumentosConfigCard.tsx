import { zodResolver } from "@hookform/resolvers/zod";
import {
  Info,
  Loader2,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ConfirmDialog, ErrorAlert, FormField } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  CampoMetadatoFormDialog,
  type CatCampoDocumentoItem,
  useCamposDocumentoMutations,
  useCamposDocumentoQuery,
  useEsquemasCodificacionQuery,
} from "@/modules/catalogos";
import {
  useDeleteCarpetaMetadatosConfigMutation,
  useUpsertCarpetaMetadatosConfigMutation,
} from "../hooks/useCarpetaMetadatos";
import {
  type CarpetaMetadatosConfigFormValues,
  carpetaMetadatosConfigSchema,
} from "../schemas/carpeta-metadatos.schema";
import type { CarpetaMetadatosConfigItem } from "../types/carpeta-metadatos.types";
import { CarpetaCamposMatrixTable } from "./CarpetaCamposMatrixTable";

function buildInitialDefaultsMap(
  source: CarpetaMetadatosConfigItem | null,
): Record<string, string> {
  const map: Record<string, string> = {};
  if (!source) return map;

  for (const [k, v] of Object.entries(source.valoresPorDefecto ?? {})) {
    if (Array.isArray(v)) map[k] = v.join(", ");
    else if (typeof v === "string") map[k] = v;
  }

  if (source.defaultTipoDocumental && !map.tipoDocumental) {
    map.tipoDocumental = source.defaultTipoDocumental;
  }
  if (source.defaultEspecialidadCodigo && !map.especialidadCodigo) {
    map.especialidadCodigo = source.defaultEspecialidadCodigo;
  }
  if (source.defaultEtapaCodigo && !map.etapaCodigo) {
    map.etapaCodigo = source.defaultEtapaCodigo;
  }
  if (source.defaultConfidencialidad && !map.confidencialidad) {
    map.confidencialidad = source.defaultConfidencialidad;
  }
  if (source.defaultEstado && !map.estado) {
    map.estado = source.defaultEstado;
  }
  if (source.defaultResponsable && !map.responsable) {
    map.responsable = source.defaultResponsable;
  }
  if (source.defaultPalabrasClave.length > 0 && !map.palabrasClave) {
    map.palabrasClave = source.defaultPalabrasClave.join(", ");
  }

  return map;
}

interface CarpetaDocumentosConfigFormProps {
  nodeId: string;
  folderName: string;
  campos: CatCampoDocumentoItem[];
  config: CarpetaMetadatosConfigItem | null;
  effectiveConfig: CarpetaMetadatosConfigItem | null;
}

function CarpetaDocumentosConfigForm({
  nodeId,
  folderName,
  campos,
  config,
  effectiveConfig,
}: CarpetaDocumentosConfigFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [deleteCampoTarget, setDeleteCampoTarget] =
    useState<CatCampoDocumentoItem | null>(null);

  const upsertMutation = useUpsertCarpetaMetadatosConfigMutation();
  const deleteMutation = useDeleteCarpetaMetadatosConfigMutation();
  const { remove: removeCampoMutation } = useCamposDocumentoMutations();
  const esquemasQuery = useEsquemasCodificacionQuery(true);

  const source = config ?? effectiveConfig;
  const isInheritedOnly = !config && Boolean(effectiveConfig);

  const defaultVisibleKeys = campos
    .filter((c) => c.visiblePorDefecto)
    .map((c) => c.clave);
  const defaultRequiredKeys = campos
    .filter((c) => c.obligatorioPorDefecto)
    .map((c) => c.clave);

  const form = useForm<CarpetaMetadatosConfigFormValues>({
    resolver: zodResolver(carpetaMetadatosConfigSchema),
    defaultValues: {
      heredarASubcarpetas: config?.heredarASubcarpetas ?? true,
      esquemaCodificacionId: source?.esquemaCodificacionId ?? "__default__",
      camposVisibles:
        source && source.camposVisibles.length > 0
          ? source.camposVisibles
          : defaultVisibleKeys,
      camposObligatorios: source
        ? source.camposObligatorios
        : defaultRequiredKeys,
      valoresPorDefecto: buildInitialDefaultsMap(source),
    },
  });

  const camposVisibles = useWatch({
    control: form.control,
    name: "camposVisibles",
  });
  const camposObligatorios = useWatch({
    control: form.control,
    name: "camposObligatorios",
  });
  const valoresPorDefecto = useWatch({
    control: form.control,
    name: "valoresPorDefecto",
  });
  const heredar = useWatch({
    control: form.control,
    name: "heredarASubcarpetas",
  });

  const handleToggleVisible = (clave: string, checked: boolean) => {
    const nextVisibles = new Set(camposVisibles);
    const nextRequired = new Set(camposObligatorios);
    if (checked) {
      nextVisibles.add(clave);
    } else {
      nextVisibles.delete(clave);
      nextRequired.delete(clave);
    }
    form.setValue("camposVisibles", Array.from(nextVisibles));
    form.setValue("camposObligatorios", Array.from(nextRequired));
  };

  const handleToggleRequired = (clave: string, checked: boolean) => {
    const nextRequired = new Set(camposObligatorios);
    const nextVisibles = new Set(camposVisibles);
    if (checked) {
      nextRequired.add(clave);
      nextVisibles.add(clave);
    } else {
      nextRequired.delete(clave);
    }
    form.setValue("camposObligatorios", Array.from(nextRequired));
    form.setValue("camposVisibles", Array.from(nextVisibles));
  };

  const handleChangeDefault = (clave: string, value: string) => {
    form.setValue("valoresPorDefecto", {
      ...valoresPorDefecto,
      [clave]: value,
    });
  };

  const onSubmit = (values: CarpetaMetadatosConfigFormValues) => {
    setSubmitError(null);
    const cleanDefaults: Record<string, unknown> = {};
    for (const [k, raw] of Object.entries(values.valoresPorDefecto)) {
      const trimmed = raw.trim();
      if (trimmed) cleanDefaults[k] = trimmed;
    }

    const palabras = (values.valoresPorDefecto.palabrasClave ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    upsertMutation.mutate(
      {
        nodeId,
        payload: {
          heredarASubcarpetas: values.heredarASubcarpetas,
          defaultTipoDocumental:
            values.valoresPorDefecto.tipoDocumental?.trim() || null,
          defaultEspecialidadCodigo:
            values.valoresPorDefecto.especialidadCodigo?.trim() || null,
          defaultEtapaCodigo:
            values.valoresPorDefecto.etapaCodigo?.trim() || null,
          defaultConfidencialidad:
            values.valoresPorDefecto.confidencialidad?.trim() || null,
          defaultEstado: values.valoresPorDefecto.estado?.trim() || null,
          defaultResponsable:
            values.valoresPorDefecto.responsable?.trim() || null,
          defaultPalabrasClave: palabras,
          camposVisibles: values.camposVisibles,
          camposObligatorios: values.camposObligatorios,
          valoresPorDefecto: cleanDefaults,
          esquemaCodificacionId:
            values.esquemaCodificacionId &&
            values.esquemaCodificacionId !== "__default__"
              ? values.esquemaCodificacionId
              : null,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            "Configuración de metadatos guardada",
            `Los documentos subidos a "${folderName}" aplicarán estas reglas.`,
          );
        },
        onError: (err) => setSubmitError(getApiErrorMessage(err)),
      },
    );
  };

  const handleConfirmDelete = () => {
    deleteMutation.mutate(nodeId, {
      onSuccess: () => {
        setConfirmResetOpen(false);
        toast.success(
          "Configuración propia eliminada",
          "La carpeta volverá a heredar de su carpeta padre si aplica.",
        );
      },
      onError: (err) => {
        setConfirmResetOpen(false);
        setSubmitError(getApiErrorMessage(err));
      },
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {submitError && <ErrorAlert message={submitError} />}

      {isInheritedOnly && (
        <div className="flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/8 px-3 py-2 text-xs text-sky-800 dark:text-sky-300">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Mostrando la configuración heredada de{" "}
            <strong>{effectiveConfig?.inheritedFromName}</strong>. Al guardar,
            crearás una regla propia para esta carpeta.
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
        <div className="space-y-0.5">
          <Label
            htmlFor="meta-heredar-subcarpetas"
            className="cursor-pointer text-xs font-semibold"
          >
            Heredar configuración a subcarpetas
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Las subcarpetas sin configuración propia usarán estos valores.
          </p>
        </div>
        <Switch
          id="meta-heredar-subcarpetas"
          checked={heredar}
          onCheckedChange={(checked) =>
            form.setValue("heredarASubcarpetas", checked)
          }
          disabled={upsertMutation.isPending}
        />
      </div>

      <FormField
        label="Esquema de codificación automática para esta carpeta"
        hint="Se heredará a subcarpetas si la herencia está activa. Si no eliges uno, aplica el esquema predeterminado global."
      >
        <Controller
          control={form.control}
          name="esquemaCodificacionId"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={upsertMutation.isPending}
            >
              <SelectTrigger className="h-8.5 text-xs">
                <SelectValue placeholder="Usar esquema predeterminado global" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__default__">
                  Usar esquema predeterminado global
                </SelectItem>
                {(esquemasQuery.data ?? []).map((esq) => (
                  <SelectItem key={esq.id} value={esq.id}>
                    {esq.nombre}
                    {esq.correlativoPorCarpeta ? " · Correlativo por carpeta" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <CarpetaCamposMatrixTable
        campos={campos}
        camposVisibles={camposVisibles}
        camposObligatorios={camposObligatorios}
        valoresPorDefecto={valoresPorDefecto}
        disabled={upsertMutation.isPending}
        onToggleVisible={handleToggleVisible}
        onToggleRequired={handleToggleRequired}
        onChangeDefault={handleChangeDefault}
        onDeleteCampo={setDeleteCampoTarget}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {config ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/8 hover:text-destructive"
            onClick={() => setConfirmResetOpen(true)}
            disabled={deleteMutation.isPending || upsertMutation.isPending}
          >
            <Trash2 className="size-3.5" />
            Quitar regla propia
          </Button>
        ) : (
          <span />
        )}

        <Button
          type="submit"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={upsertMutation.isPending}
        >
          {upsertMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          Guardar configuración
        </Button>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="¿Quitar configuración propia?"
        description={`Se eliminarán las reglas de metadatos propias de "${folderName}". Si una carpeta superior tiene herencia activa, se heredará automáticamente.`}
        confirmLabel="Quitar configuración"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteCampoTarget)}
        title="¿Eliminar campo dinámico?"
        description={`Se quitará el campo "${deleteCampoTarget?.etiqueta ?? ""}" (${deleteCampoTarget?.alfrescoPropiedad ?? ""}) del catálogo y de los formularios.`}
        confirmLabel="Eliminar campo"
        variant="destructive"
        isLoading={removeCampoMutation.isPending}
        onCancel={() => setDeleteCampoTarget(null)}
        onConfirm={() => {
          if (!deleteCampoTarget) return;
          removeCampoMutation.mutate(deleteCampoTarget.id, {
            onSuccess: () => {
              toast.success(
                "Campo eliminado",
                `Se quitó "${deleteCampoTarget.etiqueta}".`,
              );
              setDeleteCampoTarget(null);
            },
            onError: (err) => {
              toast.error("No se pudo eliminar", getApiErrorMessage(err));
              setDeleteCampoTarget(null);
            },
          });
        }}
      />
    </form>
  );
}

interface CarpetaDocumentosConfigCardProps {
  nodeId: string;
  folderName: string;
  config: CarpetaMetadatosConfigItem | null;
  effectiveConfig: CarpetaMetadatosConfigItem | null;
}

export function CarpetaDocumentosConfigCard({
  nodeId,
  folderName,
  config,
  effectiveConfig,
}: CarpetaDocumentosConfigCardProps) {
  const [newFieldOpen, setNewFieldOpen] = useState(false);
  const camposQuery = useCamposDocumentoQuery(true, true, "DOCUMENTO");
  const isInheritedOnly = !config && Boolean(effectiveConfig);

  return (
    <Card className="gap-0 border-border/80 py-0">
      <CardHeader className="gap-1 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              Campos de documento y metadatos por carpeta
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {config ? (
              <Badge
                variant="outline"
                className="h-5 border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
              >
                Configuración propia
              </Badge>
            ) : isInheritedOnly ? (
              <Badge variant="secondary" className="h-5 text-[10px]">
                Heredada de &ldquo;{effectiveConfig?.inheritedFromName}&rdquo;
              </Badge>
            ) : (
              <Badge variant="outline" className="h-5 text-[10px]">
                Sin configurar
              </Badge>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 text-[11px]"
              onClick={() => setNewFieldOpen(true)}
            >
              <Plus className="size-3" />
              Nuevo campo
            </Button>
          </div>
        </div>
        <CardDescription className="text-xs">
          Parametriza qué campos de documento (propiedades en Alfresco) son
          visibles, obligatorios y sus valores por defecto en esta carpeta.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {camposQuery.isLoading ? (
          <Skeleton className="h-56 w-full rounded-lg" />
        ) : camposQuery.isError ? (
          <ErrorAlert message={getApiErrorMessage(camposQuery.error)} />
        ) : (
          <CarpetaDocumentosConfigForm
            key={`cfg-form-${nodeId}-${config?.updatedAt ?? effectiveConfig?.updatedAt ?? "none"}-${camposQuery.data?.length ?? 0}`}
            nodeId={nodeId}
            folderName={folderName}
            campos={camposQuery.data ?? []}
            config={config}
            effectiveConfig={effectiveConfig}
          />
        )}
      </CardContent>

      <CampoMetadatoFormDialog
        open={newFieldOpen}
        defaultAmbito="DOCUMENTO"
        lockAmbito
        onClose={() => setNewFieldOpen(false)}
      />
    </Card>
  );
}
