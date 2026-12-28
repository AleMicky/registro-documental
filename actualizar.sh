#!/usr/bin/env bash
# =============================================================================
# Actualiza el sistema desde la consola (respalda antes).
#   sudo ./actualizar.sh                       descarga la versión nueva (git)
#   sudo ./actualizar.sh /ruta/paquete.tar.gz  usa un paquete entregado
# =============================================================================
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# La ruta del paquete es relativa a la carpeta desde donde se ejecuta
package="${1:-}"
[[ -z "${package}" ]] || package="$(realpath "${package}")"
exec bash "${REPO_ROOT}/instalar.sh" --actualizar "${package}"
