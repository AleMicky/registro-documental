import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "@/lib/toast";
import {
  type EsquemaCodificacionFormValues,
  esquemaCodificacionFormSchema,
  useCamposDocumentoQuery,
  useUpdateEsquemaCodificacionMutation,
} from "@/modules/catalogos";
import { type SitioEsquemaEditorCardProps } from "@/modules/repositorio/components/sitio-esquema-editor-card/SitioEsquemaEditorCardProps";

export function useSitioEsquemaEditorCardModel({
  siteId,
  esquema,
}: SitioEsquemaEditorCardProps) {
  const camposQuery = useCamposDocumentoQuery(
    true,
    true,
    "DOCUMENTO",
    siteId,
  );
  const updateMutation = useUpdateEsquemaCodificacionMutation();
  const metadataFieldOptions = useMemo(() => {
    const base = [
      { value: "proyectoCodigo", label: "Proyecto (proyectoCodigo)" },
    ];
    for (const c of camposQuery.data ?? []) {
      base.push({ value: c.clave, label: `${c.etiqueta} (${c.clave})` });
    }
    if (!base.some((o) => o.value === "tipoDocumental")) {
      base.push({ value: "tipoDocumental", label: "Tipo documental" });
    }
    return base;
  }, [camposQuery.data]);
  const form = useForm<EsquemaCodificacionFormValues>({
    resolver: zodResolver(esquemaCodificacionFormSchema),
    defaultValues: {
      nombre: esquema.nombre,
      separador: esquema.separador,
      digitosCorrelativo: esquema.digitosCorrelativo,
      prefijoRevision: esquema.prefijoRevision,
      digitosRevision: esquema.digitosRevision,
      correlativoPorCarpeta: esquema.correlativoPorCarpeta,
      segmentos: [...esquema.segmentos]
        .sort((a, b) => a.orden - b.orden)
        .map((s) => ({
          orden: s.orden,
          tipo: s.tipo,
          etiqueta: s.etiqueta,
          valorFijo: s.valorFijo ?? "",
          campoClave: s.campoClave ?? "",
          usaEnCorrelativo: s.usaEnCorrelativo,
          obligatorio: s.obligatorio,
        })),
    },
  });
  useTrackUnsavedChanges(form.formState.isDirty);
  const { fields, append, remove, swap } = useFieldArray({
    control: form.control,
    name: "segmentos",
  });
  const watched = useWatch({ control: form.control });
  const previewCode = useMemo(() => {
    const sep = watched.separador || "-";
    const corr =
      "0".repeat(Math.max(1, (watched.digitosCorrelativo ?? 3) - 1)) + "1";
    const rev = `${watched.prefijoRevision || "RV"}${"0".repeat(watched.digitosRevision ?? 2)}`;
    return (watched.segmentos ?? [])
      .map((seg) => {
        if (seg.tipo === "PREFIJO_FIJO")
          return (seg.valorFijo || "PRE").toUpperCase();
        if (seg.tipo === "GESTION") return String(new Date().getFullYear());
        if (seg.tipo === "CORRELATIVO") return corr;
        if (seg.tipo === "REVISION") return rev;
        return (seg.campoClave || "CAMPO").slice(0, 6).toUpperCase();
      })
      .join(sep);
  }, [watched]);
  const numeraPor = (watched.segmentos ?? [])
    .filter(
      (s) =>
        (s.tipo === "METADATO" || s.tipo === "GESTION") && s.usaEnCorrelativo,
    )
    .map((s) => s.etiqueta);
  if (watched.correlativoPorCarpeta) numeraPor.push("Carpeta");
  const onSubmit = form.handleSubmit((values) => {
    updateMutation.mutate(
      {
        id: esquema.id,
        payload: {
          nombre: values.nombre,
          separador: values.separador,
          digitosCorrelativo: values.digitosCorrelativo,
          prefijoRevision: values.prefijoRevision,
          digitosRevision: values.digitosRevision,
          correlativoPorCarpeta: values.correlativoPorCarpeta,
          segmentos: values.segmentos.map((s, idx) => ({
            orden: idx + 1,
            tipo: s.tipo,
            etiqueta: s.etiqueta,
            valorFijo: s.tipo === "PREFIJO_FIJO" ? s.valorFijo : null,
            campoClave: s.tipo === "METADATO" ? s.campoClave : null,
            usaEnCorrelativo:
              s.tipo === "METADATO" || s.tipo === "GESTION"
                ? s.usaEnCorrelativo
                : false,
            obligatorio: s.obligatorio,
          })),
        },
      },
      {
        onSuccess: () => {
          form.reset(values);
          toast.success("Estructura de código actualizada", values.nombre);
        },
      },
    );
  });

  return {
    updateMutation,
    metadataFieldOptions,
    form,
    fields,
    append,
    remove,
    swap,
    watched,
    previewCode,
    numeraPor,
    onSubmit,
  };
}
