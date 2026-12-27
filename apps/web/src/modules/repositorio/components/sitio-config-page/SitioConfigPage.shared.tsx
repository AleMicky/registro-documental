import {
  FileCode2,
  FolderLock,
  Hash,
  type LucideIcon,
  Mail,
  SlidersHorizontal,
  Users,
} from "lucide-react";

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

interface SitioTabItem {
  value: SitioTabValue;
  label: string;
  icon: LucideIcon;
  description: string;
}

/** Grupos de pestañas en orden de configuración: acceso, documentos, avisos. */
export const TAB_GROUPS: readonly { id: string; items: SitioTabItem[] }[] = [
  {
    id: "acceso",
    items: [
      {
        value: "carpetas",
        label: "Carpetas y ACL",
        icon: FolderLock,
        description:
          "Organiza las carpetas del sitio y define quién accede a cada una.",
      },
      {
        value: "miembros",
        label: "Miembros",
        icon: Users,
        description:
          "Grupos y usuarios con acceso al sitio, y el rol de cada uno.",
      },
    ],
  },
  {
    id: "documentos",
    items: [
      {
        value: "metadatos",
        label: "Metadatos",
        icon: SlidersHorizontal,
        description:
          "Campos que se piden en los documentos y sus listas de valores.",
      },
      {
        value: "estructura",
        label: "Formato del código",
        icon: FileCode2,
        description:
          "Elige cómo se arma el código de los documentos de este sitio.",
      },
      {
        value: "parametros",
        label: "Numeración y valores",
        icon: Hash,
        description:
          "Prefijos, dígitos, correlativos y valores propios de este sitio.",
      },
    ],
  },
  {
    id: "avisos",
    items: [
      {
        value: "notificaciones",
        label: "Correo y notificaciones",
        icon: Mail,
        description: "Correos y avisos que se envían desde este sitio.",
      },
    ],
  },
];
