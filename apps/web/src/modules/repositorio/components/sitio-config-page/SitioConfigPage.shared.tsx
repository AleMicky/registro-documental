export type SitioTabValue =
  | "carpetas"
  | "miembros"
  | "metadatos"
  | "catalogos"
  | "estructura"
  | "parametros"
  | "notificaciones";

export const VALID_TABS: readonly SitioTabValue[] = [
  "carpetas",
  "miembros",
  "metadatos",
  "catalogos",
  "estructura",
  "parametros",
  "notificaciones",
];

export function parseSiteTab(raw: string | null): SitioTabValue {
  if (raw && (VALID_TABS as readonly string[]).includes(raw)) {
    return raw as SitioTabValue;
  }
  return "carpetas";
}
