import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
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
  const upsertMutation = useUpsertCarpetaMetadatosConfigMutation();
  const deleteMutation = useDeleteCarpetaMetadatosConfigMutation();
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
  // En una sola escritura: llamar al toggle en bucle pisaría los anteriores.
  const handleAddCampos = (claves: string[], obligatorias: string[]) => {
    form.setValue(
      "camposVisibles",
      [...new Set([...camposVisibles, ...claves])],
      { shouldDirty: true },
    );
    form.setValue(
      "camposObligatorios",
      [...new Set([...camposObligatorios, ...obligatorias])],
      { shouldDirty: true },
    );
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
          // Una lista vacía significa "usar los de por defecto": para no pedir
          // ninguno se guarda solo la descripción, que ya es parte de la ficha.
          camposVisibles: values.camposVisibles.length
            ? values.camposVisibles
            : ["descripcion"],
          camposObligatorios: values.camposObligatorios,
          valoresPorDefecto: cleanDefaults,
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
    upsertMutation,
    deleteMutation,
    isInheritedOnly,
    form,
    camposVisibles,
    camposObligatorios,
    valoresPorDefecto,
    heredar,
    handleToggleVisible,
    handleToggleRequired,
    handleChangeDefault,
    handleAddCampos,
    onSubmit,
    handleConfirmDelete,
  };
}
