import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api";
import { useMiAccesoQuery } from "@/modules/seguridad/hooks/useAcceso";
import {
  type AuditoriaFilterFormValues,
  auditoriaFilterSchema,
} from "@/modules/auditoria/schemas/auditoria.schema";
import {
  type AuditoriaLogItem,
  exportAuditoriaCsv,
  listAuditoria,
  type ListAuditoriaParams,
} from "@/modules/auditoria/services/auditoria.service";
import {
  type DatePreset,
  detectDatePreset,
  formatAccionLabel,
  formatRecursoTipoLabel,
  getAccionesForRecurso,
  getDatePresetRange,
  toFilterParams,
} from "@/modules/auditoria/utils/auditoria.display";
import {
  ALL_VALUE,
  DEFAULT_FORM_VALUES,
  type AppliedFilters,
} from "@/modules/auditoria/components/auditoria-page/AuditoriaPage.shared";

export function useAuditoriaPageState() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [filters, setFilters] = useState<AppliedFilters>({});
  const [selectedLog, setSelectedLog] = useState<AuditoriaLogItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const miAccesoQuery = useMiAccesoQuery();
  const canManageSecurity = miAccesoQuery.data?.canManageSecurity ?? false;
  const form = useForm<AuditoriaFilterFormValues>({
    resolver: zodResolver(auditoriaFilterSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  });
  const watchedValues = useWatch({ control: form.control });
  const currentRecursoTipo = watchedValues.recursoTipo ?? ALL_VALUE;
  const currentDesde = watchedValues.desde ?? "";
  const currentHasta = watchedValues.hasta ?? "";
  const currentUsuario = watchedValues.usuario ?? "";
  const availableAcciones = useMemo(
    () => getAccionesForRecurso(currentRecursoTipo),
    [currentRecursoTipo],
  );
  const activeDatePreset = useMemo(
    () => detectDatePreset(currentDesde, currentHasta),
    [currentDesde, currentHasta],
  );
  const queryParams: ListAuditoriaParams = {
    page,
    limit,
    ...filters,
  };
  const auditoriaQuery = useQuery({
    queryKey: ["auditoria", queryParams],
    queryFn: () => listAuditoria(queryParams),
    enabled: canManageSecurity,
    placeholderData: keepPreviousData,
  });
  const applyFormValues = useCallback((values: AuditoriaFilterFormValues) => {
    setPage(1);
    setExportError(null);
    setFilters(toFilterParams(values, ALL_VALUE));
  }, []);
  const handleFilterSubmit = (values: AuditoriaFilterFormValues) => {
    applyFormValues(values);
  };
  const handleRecursoChange = (nextRecurso: string) => {
    form.setValue("recursoTipo", nextRecurso);
    const nextAcciones = getAccionesForRecurso(nextRecurso);
    const currentAccion = form.getValues("accion");
    if (currentAccion !== ALL_VALUE && !nextAcciones.includes(currentAccion)) {
      form.setValue("accion", ALL_VALUE);
    }
    const nextValues = form.getValues();
    if (
      !nextValues.desde ||
      !nextValues.hasta ||
      nextValues.hasta >= nextValues.desde
    ) {
      form.clearErrors("hasta");
      applyFormValues(nextValues);
    }
  };
  const handleAccionChange = (nextAccion: string) => {
    form.setValue("accion", nextAccion);
    const nextValues = form.getValues();
    if (
      !nextValues.desde ||
      !nextValues.hasta ||
      nextValues.hasta >= nextValues.desde
    ) {
      form.clearErrors("hasta");
      applyFormValues(nextValues);
    }
  };
  const handleDatePreset = (preset: DatePreset) => {
    if (activeDatePreset === preset) {
      form.setValue("desde", "");
      form.setValue("hasta", "");
    } else {
      const range = getDatePresetRange(preset);
      form.setValue("desde", range.desde);
      form.setValue("hasta", range.hasta);
    }
    form.clearErrors("hasta");
    applyFormValues(form.getValues());
  };
  const handleReset = useCallback(() => {
    form.reset(DEFAULT_FORM_VALUES);
    setPage(1);
    setFilters({});
    setExportError(null);
  }, [form]);
  const removeSingleFilter = useCallback(
    (key: keyof AppliedFilters) => {
      if (key === "usuario") {
        form.setValue("usuario", "");
      } else if (key === "recursoTipo") {
        form.setValue("recursoTipo", ALL_VALUE);
      } else if (key === "accion") {
        form.setValue("accion", ALL_VALUE);
      } else if (key === "desde") {
        form.setValue("desde", "");
        form.clearErrors("hasta");
      } else if (key === "hasta") {
        form.setValue("hasta", "");
        form.clearErrors("hasta");
      }
      setPage(1);
      setFilters((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [form],
  );
  const handleQuickFilterByUser = useCallback(
    (usuario: string) => {
      form.setValue("usuario", usuario);
      applyFormValues(form.getValues());
    },
    [applyFormValues, form],
  );
  const handleQuickFilterByRecursoTipo = useCallback(
    (recursoTipo: string) => {
      form.setValue("recursoTipo", recursoTipo);
      const nextAcciones = getAccionesForRecurso(recursoTipo);
      if (
        form.getValues("accion") !== ALL_VALUE &&
        !nextAcciones.includes(form.getValues("accion"))
      ) {
        form.setValue("accion", ALL_VALUE);
      }
      applyFormValues(form.getValues());
    },
    [applyFormValues, form],
  );
  const handlePageSizeChange = (nextLimit: number) => {
    setLimit(nextLimit);
    setPage(1);
  };
  const handleExportCsv = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      await exportAuditoriaCsv(filters);
    } catch (error) {
      setExportError(getApiErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  };
  const items = auditoriaQuery.data?.data ?? [];
  const meta = auditoriaQuery.data?.meta;
  const activeFilterChips = useMemo(() => {
    const chips: { key: keyof AppliedFilters; label: string; value: string }[] =
      [];
    if (filters.usuario) {
      chips.push({ key: "usuario", label: "Usuario", value: filters.usuario });
    }
    if (filters.recursoTipo) {
      chips.push({
        key: "recursoTipo",
        label: "Recurso",
        value: formatRecursoTipoLabel(filters.recursoTipo),
      });
    }
    if (filters.accion) {
      chips.push({
        key: "accion",
        label: "Acción",
        value: formatAccionLabel(filters.accion),
      });
    }
    if (filters.desde) {
      chips.push({
        key: "desde",
        label: "Desde",
        value: filters.desde.slice(0, 10),
      });
    }
    if (filters.hasta) {
      chips.push({
        key: "hasta",
        label: "Hasta",
        value: filters.hasta.slice(0, 10),
      });
    }
    return chips;
  }, [filters]);

  return {
    setPage,
    selectedLog,
    setSelectedLog,
    isExporting,
    exportError,
    miAccesoQuery,
    canManageSecurity,
    form,
    watchedValues,
    currentRecursoTipo,
    currentDesde,
    currentHasta,
    currentUsuario,
    availableAcciones,
    activeDatePreset,
    auditoriaQuery,
    handleFilterSubmit,
    handleRecursoChange,
    handleAccionChange,
    handleDatePreset,
    handleReset,
    removeSingleFilter,
    handleQuickFilterByUser,
    handleQuickFilterByRecursoTipo,
    handlePageSizeChange,
    handleExportCsv,
    items,
    meta,
    activeFilterChips,
  };
}
