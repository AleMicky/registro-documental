#!/usr/bin/env bash
# =============================================================================
# ENDE Registro Documental — instalador guiado
#   sudo ./instalar.sh
# Si el sistema ya está instalado, abre el menú de mantenimiento.
# =============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${REPO_ROOT}"
for part in common ui checks questions env database nginx keycloak alfresco verify manage flow; do
  # shellcheck source=/dev/null
  source "${REPO_ROOT}/infrastructure/installer/${part}.sh"
done

main "$@"
