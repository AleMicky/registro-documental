import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type CatEsquemaCodificacionItem,
  useCreateEsquemaCodificacionMutation,
  useDeleteEsquemaCodificacionMutation,
  useEsquemasCodificacionQuery,
} from "@/modules/catalogos";
import {
  useCreateSitioFormatoCodigoMutation,
  useUpsertSitioConfigMutation,
} from "@/modules/repositorio/hooks/useSitioConfig";
import {
  createSitioEsquemaSchema,
  type CreateSitioEsquemaValues,
  type SitioEstructuraCodigoTabProps,
} from "@/modules/repositorio/components/sitio-estructura-codigo-tab/SitioEstructuraCodigoTab.shared";

export function useSitioEstructuraCodigoTabModel({
  siteId,
  siteTitle,
  detalle,
}: SitioEstructuraCodigoTabProps) {
  const esquemasQuery = useEsquemasCodificacionQuery(true, siteId);
  const createMutation = useCreateEsquemaCodificacionMutation();
  const deleteMutation = useDeleteEsquemaCodificacionMutation();
  const upsertSitioMutation = useUpsertSitioConfigMutation();
  const formatoMutation = useCreateSitioFormatoCodigoMutation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<CatEsquemaCodificacionItem | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const esquemas = useMemo(
    () => (esquemasQuery.data ?? []).filter((e) => e.siteId === siteId),
    [esquemasQuery.data, siteId],
  );
  // Formato compartido que el sitio aún usa; no se edita desde aquí.
  const esquemaCompartido =
    (esquemasQuery.data ?? []).find(
      (e) => e.id === detalle.esquemaEfectivoId && e.siteId !== siteId,
    ) ?? null;
  const selectedEsquema =
    esquemas.find((e) => e.id === selectedId) ??
    esquemas.find((e) => e.id === detalle.esquemaEfectivoId) ??
    esquemas[0] ??
    null;
  const createForm = useForm<CreateSitioEsquemaValues>({
    resolver: zodResolver(createSitioEsquemaSchema),
    defaultValues: {
      codigo: `${siteId.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_STD`,
      nombre: `Estructura ${siteTitle}`,
      prefijoInicial: siteId.slice(0, 4).toUpperCase(),
    },
  });
  const handleAssignToSite = (esquema: CatEsquemaCodificacionItem) => {
    setActionError(null);
    upsertSitioMutation.mutate(
      {
        siteId,
        payload: { esquemaCodificacionId: esquema.id },
      },
      {
        onSuccess: () => {
          toast.success(
            "Estructura asignada al sitio",
            `"${esquema.nombre}" ahora es la estructura activa de ${siteTitle}.`,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  };
  const handleCreateOwn = () => {
    setActionError(null);
    formatoMutation.mutate(siteId, {
      onSuccess: (created) => {
        setSelectedId(created.id);
        toast.success("Formato propio del sitio creado", created.nombre);
      },
      onError: (err) => setActionError(getApiErrorMessage(err)),
    });
  };
  const onCreateSubmit = createForm.handleSubmit((values) => {
    setActionError(null);
    const prefijo = values.prefijoInicial.trim().toUpperCase() || "DOC";
    createMutation.mutate(
      {
        codigo: values.codigo,
        nombre: values.nombre,
        siteId,
        separador: "-",
        digitosCorrelativo: 3,
        prefijoRevision: "RV",
        digitosRevision: 2,
        correlativoPorCarpeta: false,
        segmentos: [
          {
            orden: 1,
            tipo: "PREFIJO_FIJO",
            etiqueta: "Prefijo",
            valorFijo: prefijo,
            campoClave: null,
            usaEnCorrelativo: false,
            obligatorio: true,
          },
          {
            orden: 2,
            tipo: "METADATO",
            etiqueta: "Tipo documental",
            valorFijo: null,
            campoClave: "tipoDocumental",
            usaEnCorrelativo: true,
            obligatorio: true,
          },
          {
            orden: 3,
            tipo: "CORRELATIVO",
            etiqueta: "Correlativo",
            valorFijo: null,
            campoClave: null,
            usaEnCorrelativo: false,
            obligatorio: true,
          },
          {
            orden: 4,
            tipo: "REVISION",
            etiqueta: "Revisión",
            valorFijo: null,
            campoClave: null,
            usaEnCorrelativo: false,
            obligatorio: true,
          },
        ],
      },
      {
        onSuccess: (created) => {
          setCreateOpen(false);
          setSelectedId(created.id);
          upsertSitioMutation.mutate({
            siteId,
            payload: { esquemaCodificacionId: created.id },
          });
          toast.success(
            "Estructura creada y asignada al sitio",
            created.nombre,
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  });

  return {
    esquemasQuery,
    createMutation,
    deleteMutation,
    upsertSitioMutation,
    selectedId,
    setSelectedId,
    createOpen,
    setCreateOpen,
    deleting,
    setDeleting,
    actionError,
    setActionError,
    esquemas,
    selectedEsquema,
    createForm,
    handleAssignToSite,
    handleCreateOwn,
    esquemaCompartido,
    formatoMutation,
    onCreateSubmit,
  };
}
