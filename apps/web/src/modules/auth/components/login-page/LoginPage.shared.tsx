import { FileSearch, FolderOpen, History, ShieldCheck } from "lucide-react";

export interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export type LoginStep = "credentials" | "totp";

export const CURRENT_YEAR = new Date().getFullYear();

export const platformModules = [
  { icon: FolderOpen, label: "Expedientes" },
  { icon: FileSearch, label: "Búsqueda global" },
  { icon: ShieldCheck, label: "Control de acceso" },
  { icon: History, label: "Auditoría" },
];
