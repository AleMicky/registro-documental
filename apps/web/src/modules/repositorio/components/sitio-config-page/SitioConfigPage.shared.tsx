export type SitioTabValue =
  | "carpetas"
  | "miembros"
  | "metadatos"
  | "estructura"
  | "parametros"
  | "notificaciones";

export const VALID_TABS: readonly SitioTabValue[] = [
  "carpetas",
  "miembros",
  "metadatos",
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

export const TAB_DESCRIPTIONS: Record<SitioTabValue, string> = {
  carpetas: "Organiza las carpetas del sitio y define quién accede a cada una.",
  miembros: "Grupos y usuarios con acceso al sitio, y el rol de cada uno.",
  metadatos: "Campos que se piden en los documentos y sus listas de valores.",
  estructura:
    "Elige cómo se arma el código de los documentos de este sitio.",
  parametros: "Prefijos, dígitos, correlativos y valores propios de este sitio.",
  notificaciones: "Correos y avisos que se envían desde este sitio.",
};
