import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useCarpetaMetadatosEfectivaQuery } from "@/modules/repositorio/hooks/useCarpetaMetadatos";
import { useSitioConfigQuery } from "@/modules/repositorio/hooks/useSitioConfig";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "@/lib/toast";
import {
  type EsquemaCodificacionFormValues,
  esquemaCodificacionFormSchema,
  fechaDeHoy,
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
          usarNombre: Boolean(s.usarNombre),
          formatoFecha: s.formatoFecha ?? "AAAA",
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
  // Solo los campos que el sitio pide; lo ya elegido en el formato se avisa.
  const sitioQuery = useSitioConfigQuery(siteId);
  const pedidosQuery = useCarpetaMetadatosEfectivaQuery(
    sitioQuery.data?.documentLibraryNodeId ?? null,
  );
  const pedidos = pedidosQuery.data?.camposVisibles;
  const campos = camposQuery.data ?? [];
  // Un campo con varios valores no puede formar parte del código.
  const esMultiple = (tipo?: string) =>
    tipo === "SELECCION_MULTIPLE" || tipo === "LISTA";
  const metadataFieldOptions = campos
    .filter(
      (c) =>
        !esMultiple(c.tipoControl) &&
        (c.siteId === siteId ||
          (pedidos?.length ? pedidos.includes(c.clave) : c.visiblePorDefecto)),
    )
    .map((c) => ({ value: c.clave, label: `${c.etiqueta} (${c.clave})` }));
  const clavesConOpciones = new Set(
    campos
      .filter(
        (c) => c.tipoControl.startsWith("SELEC") || Boolean(c.catalogoFuente),
      )
      .map((c) => c.clave),
  );
  for (const { campoClave: clave } of watched.segmentos ?? []) {
    if (!clave || metadataFieldOptions.some((o) => o.value === clave)) continue;
    const campo = campos.find((c) => c.clave === clave);
    const motivo = esMultiple(campo?.tipoControl)
      ? "admite varios valores: cámbielo"
      : "no se pide en este sitio";
    metadataFieldOptions.push({
      value: clave,
      label: `${campo?.etiqueta ?? clave} (${motivo})`,
    });
  }
  const previewCode = useMemo(() => {
    const sep = watched.separador || "-";
    const corr =
      "0".repeat(Math.max(1, (watched.digitosCorrelativo ?? 3) - 1)) + "1";
    const rev = `${watched.prefijoRevision || "RV"}${"0".repeat(watched.digitosRevision ?? 2)}`;
    return (watched.segmentos ?? [])
      .map((seg) => {
        if (seg.tipo === "PREFIJO_FIJO")
          return (seg.valorFijo || "PRE").toUpperCase();
        if (seg.tipo === "GESTION") {
          const [anio, mes, dia] = fechaDeHoy().split("-");
          if (seg.formatoFecha === "AA") return anio.slice(-2);
          if (seg.formatoFecha === "AAMM") return `${anio.slice(-2)}${mes}`;
          if (seg.formatoFecha === "AAAAMMDD") return `${anio}${mes}${dia}`;
          return anio;
        }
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
            usarNombre: s.tipo === "METADATO" && s.usarNombre,
            formatoFecha: s.tipo === "GESTION" ? s.formatoFecha : null,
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
    clavesConOpciones,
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
