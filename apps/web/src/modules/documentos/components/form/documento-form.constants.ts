import { FilePlus2, type LucideIcon, Save, Upload } from "lucide-react";
import type {
  Documento,
  DocumentoConfidencialidad,
  FolderDocumentItem,
  SelectedSpaceFolder,
} from "../../types";

export const NONE_VALUE = "__NONE__";

export type DocumentoFormMode = "create" | "edit" | "catalog";

export interface DocumentoFormLocationState {
  targetFolder?: SelectedSpaceFolder | null;
  documento?: Documento;
  catalogItem?: FolderDocumentItem;
  returnTo?: string;
  returnFolder?: SelectedSpaceFolder | null;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface LinkedFileInfo {
  nodeId: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number;
  versionLabel?: string | null;
  path?: string | null;
}

export interface FormPageMeta {
  title: string;
  badge: string;
  subtitle: string;
  submitLabel: string;
  submitIcon: LucideIcon;
}

export const CONFIDENCIALIDAD_STYLES: Record<
  DocumentoConfidencialidad,
  { dot: string; active: string }
> = {
  PUBLICA: {
    dot: "bg-emerald-500",
    active:
      "border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  INTERNA: {
    dot: "bg-sky-500",
    active:
      "border-sky-500/45 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  CONFIDENCIAL: {
    dot: "bg-amber-500",
    active:
      "border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  RESERVADA: {
    dot: "bg-rose-500",
    active:
      "border-rose-500/45 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  },
  PUBLICO: {
    dot: "bg-emerald-500",
    active:
      "border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  },
  INTERNO: {
    dot: "bg-sky-500",
    active:
      "border-sky-500/45 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  },
  RESTRINGIDO: {
    dot: "bg-rose-500",
    active:
      "border-rose-500/45 bg-rose-500/10 text-rose-800 dark:text-rose-300",
  },
};

export function getFormPageMeta(
  mode: DocumentoFormMode,
  documento: Documento | null,
): FormPageMeta {
  if (mode === "create") {
    return {
      title: "Subir nuevo documento",
      badge: "Nuevo registro",
      subtitle:
        "Adjunta el archivo para Alfresco y completa su ficha documental.",
      submitLabel: "Subir y registrar",
      submitIcon: Upload,
    };
  }
  if (mode === "edit") {
    return {
      title: "Editar ficha documental",
      badge: documento?.codigo ? documento.codigo : "Edición",
      subtitle:
        "Actualiza la clasificación documental sincronizada con Alfresco.",
      submitLabel: "Guardar cambios",
      submitIcon: Save,
    };
  }
  return {
    title: "Catalogar archivo de Alfresco",
    badge: "Catalogación",
    subtitle:
      "Crea la ficha documental en PostgreSQL sin volver a subir el archivo.",
    submitLabel: "Crear ficha",
    submitIcon: FilePlus2,
  };
}

export function focusElementById(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  if (typeof el.focus === "function") {
    el.focus();
  }
}
