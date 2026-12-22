#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Verificación de integridad de respaldos generados por backup-all.sh
# Uso: ./infrastructure/scripts/verify-backup.sh <directorio_backup>
# =============================================================================

BACKUP_DIR="${1:-}"

if [[ -z "${BACKUP_DIR}" || ! -d "${BACKUP_DIR}" ]]; then
  echo "Uso: $0 <ruta_al_directorio_de_backup>" >&2
  exit 1
fi

echo "[1/3] Verificando checksums SHA-256 en ${BACKUP_DIR}..."
(cd "${BACKUP_DIR}" && sha256sum -c SHA256SUMS)

echo "[2/3] Verificando integridad del archivo tar.gz de ContentStore..."
tar -tzf "${BACKUP_DIR}/alfresco-contentstore.tar.gz" > /dev/null
echo "✓ alfresco-contentstore.tar.gz válido."

echo "[3/3] Verificando cabecera de dumps PostgreSQL..."
for dump in alfresco-db.dump registro-documental-db.dump; do
  if [[ ! -s "${BACKUP_DIR}/${dump}" ]]; then
    echo "✗ Error: ${dump} está vacío o no existe." >&2
    exit 1
  fi
  if command -v pg_restore >/dev/null 2>&1; then
    pg_restore --list "${BACKUP_DIR}/${dump}" > /dev/null
  fi
  echo "✓ ${dump} válido."
done

echo ""
echo "✓ Verificación de respaldo completada exitosamente."
