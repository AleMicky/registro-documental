import {
  AUDITORIA_ACCIONES,
  type AuditoriaFilterFormValues,
} from "../schemas/auditoria.schema";

export type AccionTone =
  | "create"
  | "update"
  | "delete"
  | "security"
  | "read"
  | "neutral";

export interface AccionVisualMeta {
  tone: AccionTone;
  badgeClassName: string;
  dotClassName: string;
}

const TONE_STYLES: Record<AccionTone, Omit<AccionVisualMeta, "tone">> = {
  create: {
    badgeClassName:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300",
    dotClassName: "bg-emerald-500 dark:bg-emerald-400",
  },
  update: {
    badgeClassName:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300",
    dotClassName: "bg-sky-500 dark:bg-sky-400",
  },
  delete: {
    badgeClassName:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300",
    dotClassName: "bg-rose-500 dark:bg-rose-400",
  },
  security: {
    badgeClassName:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300",
    dotClassName: "bg-amber-500 dark:bg-amber-400",
  },
  read: {
    badgeClassName:
      "border-border bg-muted/60 text-muted-foreground dark:bg-muted/40",
    dotClassName: "bg-muted-foreground/70",
  },
  neutral: {
    badgeClassName:
      "border-border bg-secondary/70 text-secondary-foreground",
    dotClassName: "bg-secondary-foreground/60",
  },
};

export function getAccionVisual(accion: string): AccionVisualMeta {
  const upper = accion.toUpperCase();

  if (
    upper.includes("ELIMINAD") ||
    upper.includes("PURGAD") ||
    upper.includes("REMOVID")
  ) {
    return { tone: "delete", ...TONE_STYLES.delete };
  }

  if (
    upper.startsWith("ACL_") ||
    upper.includes("PASSWORD") ||
    upper.includes("ROLES_") ||
    upper.includes("GRUPOS_")
  ) {
    return { tone: "security", ...TONE_STYLES.security };
  }

  if (
    upper.includes("CREAD") ||
    upper.includes("AGREGAD") ||
    upper.includes("IMPORTAD") ||
    upper.includes("RESTAURAD") ||
    upper.includes("CATALOGAD")
  ) {
    return { tone: "create", ...TONE_STYLES.create };
  }

  if (
    upper.includes("ACTUALIZAD") ||
    upper.includes("MOVID") ||
    upper.includes("VERSIONAD") ||
    upper.includes("APLICAD") ||
    upper.includes("EJECUTAD")
  ) {
    return { tone: "update", ...TONE_STYLES.update };
  }

  if (upper.includes("VISUALIZAD") || upper.includes("DESCARGAD")) {
    return { tone: "read", ...TONE_STYLES.read };
  }

  return { tone: "neutral", ...TONE_STYLES.neutral };
}

const TOKEN_OVERRIDES: Record<string, string> = {
  ACL: "ACL",
  ALFRESCO: "Alfresco",
  PASSWORD: "contraseña",
  RESET: "restablecida",
  CATALOGO: "Catálogo",
  RECONCILIACION: "Reconciliación",
  AREA: "área",
};

export function formatAccionLabel(accion: string): string {
  const tokens = accion.split("_").filter(Boolean);
  if (tokens.length === 0) return accion;

  return tokens
    .map((token, idx) => {
      const override = TOKEN_OVERRIDES[token];
      if (override) {
        return idx === 0
          ? override.charAt(0).toUpperCase() + override.slice(1)
          : override;
      }
      const lower = token.toLowerCase();
      return idx === 0
        ? lower.charAt(0).toUpperCase() + lower.slice(1)
        : lower;
    })
    .join(" ");
}

export const RECURSO_TIPO_LABELS: Record<string, string> = {
  DOCUMENTO: "Documento",
  EXPEDIENTE: "Expediente",
  SITIO: "Sitio",
  ACL: "ACL",
  PAPELERA: "Papelera",
  USUARIO: "Usuario",
  ROL: "Rol",
  GRUPO: "Grupo",
  CATALOGO: "Catálogo",
  PLANTILLA: "Plantilla",
  RECONCILIACION: "Reconciliación",
};

export function formatRecursoTipoLabel(tipo: string): string {
  return RECURSO_TIPO_LABELS[tipo] ?? tipo;
}

export function getAccionesForRecurso(recursoTipo: string): readonly string[] {
  if (!recursoTipo || recursoTipo === "ALL") {
    return AUDITORIA_ACCIONES;
  }

  const prefixes =
    recursoTipo === "USUARIO"
      ? ["USUARIO_", "USUARIOS_"]
      : [`${recursoTipo}_`];

  const matching = AUDITORIA_ACCIONES.filter((acc) =>
    prefixes.some((prefix) => acc.startsWith(prefix)),
  );

  return matching.length > 0 ? matching : AUDITORIA_ACCIONES;
}

export function formatCompactDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear()).slice(-2);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

export function formatDetailPrimitive(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    if (value.every((v) => typeof v !== "object" || v === null)) {
      return value.map(String).join(", ");
    }
    return `${value.length} elemento(s)`;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return "[objeto]";
  }
}

export interface DetailEntryPreview {
  key: string;
  value: string;
}

export function extractDetailPreview(
  detalle: Record<string, unknown> | null,
  maxEntries = 2,
): { entries: DetailEntryPreview[]; remaining: number } {
  if (!detalle) return { entries: [], remaining: 0 };
  const rawEntries = Object.entries(detalle).filter(
    ([, val]) => val !== undefined && val !== null && val !== "",
  );
  const entries = rawEntries.slice(0, maxEntries).map(([key, val]) => ({
    key,
    value: formatDetailPrimitive(val),
  }));
  return {
    entries,
    remaining: Math.max(0, rawEntries.length - maxEntries),
  };
}

export type DatePreset = "today" | "7d" | "30d";

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDatePresetRange(preset: DatePreset): {
  desde: string;
  hasta: string;
} {
  const now = new Date();
  const hasta = toLocalIsoDate(now);
  const start = new Date(now);

  if (preset === "7d") {
    start.setDate(start.getDate() - 6);
  } else if (preset === "30d") {
    start.setDate(start.getDate() - 29);
  }

  return {
    desde: toLocalIsoDate(start),
    hasta,
  };
}

export function detectDatePreset(
  desde: string,
  hasta: string,
): DatePreset | null {
  if (!desde || !hasta) return null;
  for (const preset of ["today", "7d", "30d"] as const) {
    const range = getDatePresetRange(preset);
    if (range.desde === desde && range.hasta === hasta) {
      return preset;
    }
  }
  return null;
}

export function toFilterParams(
  values: AuditoriaFilterFormValues,
  allValue: string,
) {
  return {
    usuario: values.usuario.trim() || undefined,
    recursoTipo:
      values.recursoTipo !== allValue ? values.recursoTipo : undefined,
    accion: values.accion !== allValue ? values.accion : undefined,
    desde: values.desde ? `${values.desde}T00:00:00.000Z` : undefined,
    hasta: values.hasta ? `${values.hasta}T23:59:59.999Z` : undefined,
  };
}
