import { ALL_VALUE } from "@/modules/auditoria/components/auditoria-page/AuditoriaPage.shared";
import { useAuditoriaPageState } from "@/modules/auditoria/hooks/auditoria-page/useAuditoriaPageState";

export function useAuditoriaPageActions(
  m0: ReturnType<typeof useAuditoriaPageState>,
) {
  const {
    watchedValues,
    currentRecursoTipo,
    currentDesde,
    currentHasta,
    currentUsuario,
    activeFilterChips,
  } = m0;
  const hasAnyFilterOrInput =
    activeFilterChips.length > 0 ||
    Boolean(currentUsuario.trim()) ||
    currentRecursoTipo !== ALL_VALUE ||
    (watchedValues.accion ?? ALL_VALUE) !== ALL_VALUE ||
    Boolean(currentDesde) ||
    Boolean(currentHasta);

  return { hasAnyFilterOrInput };
}
