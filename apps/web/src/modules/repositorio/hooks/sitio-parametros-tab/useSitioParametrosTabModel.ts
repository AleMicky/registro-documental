import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useEsquemasCodificacionQuery } from "@/modules/catalogos";
import {
  useResetSitioConfigMutation,
  useSitioCorrelativosQuery,
  useUpsertSitioConfigMutation,
} from "@/modules/repositorio/hooks/useSitioConfig";
import {
  type SitioParametrosFormValues,
  sitioParametrosFormSchema,
} from "@/modules/repositorio/schemas/sitio-config.schema";
import {
  GLOBAL_SCHEME_VALUE,
  type SitioParametrosTabProps,
} from "@/modules/repositorio/components/sitio-parametros-tab/SitioParametrosTab.shared";

export function useSitioParametrosTabModel({
  siteId,
  detalle,
}: SitioParametrosTabProps) {
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const esquemasQuery = useEsquemasCodificacionQuery(true, siteId);
  const correlativosQuery = useSitioCorrelativosQuery(siteId);
  const upsertMutation = useUpsertSitioConfigMutation();
  const resetMutation = useResetSitioConfigMutation();
  const form = useForm<SitioParametrosFormValues>({
    resolver: zodResolver(sitioParametrosFormSchema),
    defaultValues: {
      esquemaCodificacionId:
        detalle.config?.esquemaCodificacionId ?? GLOBAL_SCHEME_VALUE,
      correlativoPorSitio: detalle.config?.correlativoPorSitio ?? false,
      prefijoSitio: detalle.config?.prefijoSitio ?? "",
      prefijoRevisionOverride: detalle.config?.prefijoRevisionOverride ?? "",
      digitosCorrelativoOverride:
        detalle.config?.digitosCorrelativoOverride != null
          ? String(detalle.config.digitosCorrelativoOverride)
          : "",
      parametrosOverride: detalle.config?.parametrosOverride ?? {},
    },
  });
  useEffect(() => {
    form.reset({
      esquemaCodificacionId:
        detalle.config?.esquemaCodificacionId ?? GLOBAL_SCHEME_VALUE,
      correlativoPorSitio: detalle.config?.correlativoPorSitio ?? false,
      prefijoSitio: detalle.config?.prefijoSitio ?? "",
      prefijoRevisionOverride: detalle.config?.prefijoRevisionOverride ?? "",
      digitosCorrelativoOverride:
        detalle.config?.digitosCorrelativoOverride != null
          ? String(detalle.config.digitosCorrelativoOverride)
          : "",
      parametrosOverride: detalle.config?.parametrosOverride ?? {},
    });
  }, [detalle, form]);
  const onSubmit = form.handleSubmit((values) => {
    setActionError(null);
    const cleanedOverrides: Record<string, string> = {};
    for (const [key, val] of Object.entries(values.parametrosOverride)) {
      if (val.trim()) cleanedOverrides[key] = val.trim();
    }

    upsertMutation.mutate(
      {
        siteId,
        payload: {
          esquemaCodificacionId:
            values.esquemaCodificacionId === GLOBAL_SCHEME_VALUE
              ? null
              : values.esquemaCodificacionId,
          correlativoPorSitio: values.correlativoPorSitio,
          prefijoSitio: values.prefijoSitio.trim() || null,
          prefijoRevisionOverride:
            values.prefijoRevisionOverride.trim() || null,
          digitosCorrelativoOverride: values.digitosCorrelativoOverride.trim()
            ? Number.parseInt(values.digitosCorrelativoOverride.trim(), 10)
            : null,
          parametrosOverride: cleanedOverrides,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            "Parámetros del sitio guardados",
            "Los cambios aplicarán a la codificación y documentos del sitio.",
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  });
  const correlativos = correlativosQuery.data ?? [];

  return {
    resetDialogOpen,
    setResetDialogOpen,
    actionError,
    setActionError,
    esquemasQuery,
    upsertMutation,
    resetMutation,
    form,
    onSubmit,
    correlativos,
  };
}
