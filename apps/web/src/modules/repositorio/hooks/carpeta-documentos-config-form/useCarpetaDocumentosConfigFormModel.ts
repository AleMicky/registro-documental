import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type CatCampoDocumentoItem,
  useCamposDocumentoMutations,
  useEsquemasCodificacionQuery,
} from "@/modules/catalogos";
import {
  useDeleteCarpetaMetadatosConfigMutation,
  useUpsertCarpetaMetadatosConfigMutation,
} from "@/modules/repositorio/hooks/useCarpetaMetadatos";
import {
  type CarpetaMetadatosConfigFormValues,
  carpetaMetadatosConfigSchema,
} from "@/modules/repositorio/schemas/carpeta-metadatos.schema";
import {
  buildInitialDefaultsMap,
  type CarpetaDocumentosConfigFormProps,
} from "@/modules/repositorio/components/carpeta-documentos-config-card/CarpetaDocumentosConfigCard.shared";

export function useCarpetaDocumentosConfigFormModel({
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
  useTrackUnsavedChanges(form.formState.isDirty);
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
    form.setValue("camposVisibles", Array.from(nextVisibles), {
      shouldDirty: true,
    });
    form.setValue("camposObligatorios", Array.from(nextRequired), {
      shouldDirty: true,
    });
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
    form.setValue("camposObligatorios", Array.from(nextRequired), {
      shouldDirty: true,
    });
    form.setValue("camposVisibles", Array.from(nextVisibles), {
      shouldDirty: true,
    });
  };
  const handleChangeDefault = (clave: string, value: string) => {
    form.setValue(
      "valoresPorDefecto",
      { ...valoresPorDefecto, [clave]: value },
      { shouldDirty: true },
    );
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

  return {
    submitError,
    confirmResetOpen,
    setConfirmResetOpen,
    deleteCampoTarget,
    setDeleteCampoTarget,
    upsertMutation,
    deleteMutation,
    removeCampoMutation,
    esquemasQuery,
    isInheritedOnly,
    form,
    camposVisibles,
    camposObligatorios,
    valoresPorDefecto,
    heredar,
    handleToggleVisible,
    handleToggleRequired,
    handleChangeDefault,
    onSubmit,
    handleConfirmDelete,
  };
}
