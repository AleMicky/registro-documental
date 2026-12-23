import type { AuditoriaLogItem } from "@/modules/auditoria/services/auditoria.service";

export interface AuditoriaDetailSheetProps {
  log: AuditoriaLogItem | null;
  onClose: () => void;
  onFilterByUser?: (usuario: string) => void;
  onFilterByRecursoTipo?: (recursoTipo: string) => void;
}
