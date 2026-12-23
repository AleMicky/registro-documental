import type { AlfrescoSiteVisibility } from "@/modules/repositorio/types/sitios.types";

export type VisibilityFilter = "ALL" | AlfrescoSiteVisibility;

export const VISIBILITY_FILTERS: Array<{
  value: VisibilityFilter;
  label: string;
}> = [
  { value: "ALL", label: "Todos" },
  { value: "PRIVATE", label: "Privado" },
  { value: "MODERATED", label: "Moderado" },
  { value: "PUBLIC", label: "Público" },
];
