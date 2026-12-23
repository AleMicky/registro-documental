import { type AuditoriaFilterFormValues } from "@/modules/auditoria/schemas/auditoria.schema";
import { type ListAuditoriaParams } from "@/modules/auditoria/services/auditoria.service";
import { type DatePreset } from "@/modules/auditoria/utils/auditoria.display";

export const ALL_VALUE = "ALL";

export const PAGE_SIZE_OPTIONS = [20, 50, 100];

export const DEFAULT_FORM_VALUES: AuditoriaFilterFormValues = {
  usuario: "",
  recursoTipo: ALL_VALUE,
  accion: ALL_VALUE,
  desde: "",
  hasta: "",
};

export const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7d" },
  { id: "30d", label: "30d" },
];

export type AppliedFilters = Omit<ListAuditoriaParams, "page" | "limit">;
