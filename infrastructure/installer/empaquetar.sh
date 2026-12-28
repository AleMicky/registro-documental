#!/usr/bin/env bash
# Para quien desarrolla: crea el paquete a entregar, con la última versión confirmada en git.
#   ./infrastructure/installer/empaquetar.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
git diff --quiet HEAD || echo "AVISO: hay cambios sin commit; NO se incluyen en el paquete." >&2
mkdir -p backups
out="backups/registro-documental-$(date +%Y%m%d)-$(git rev-parse --short HEAD).tar.gz"
git archive --format=tar.gz -o "${out}" HEAD
echo "Paquete creado: ${out}"
