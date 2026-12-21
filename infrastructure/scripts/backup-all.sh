#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Backup sincronizado: Alfresco (ContentStore + PostgreSQL) + BD de Negocio
#
# Orden consistente obligatorio para Alfresco:
#   1. Respaldar ContentStore (alf_data) PRIMERO
#   2. Respaldar PostgreSQL de Alfresco DESPUÉS
#   3. Respaldar PostgreSQL de la aplicación (registro_documental)
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
if [[ -f "${REPO_ROOT}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${REPO_ROOT}/.env"
  set +a
fi

BACKUP_ROOT="${BACKUP_ROOT:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
TARGET_DIR="${BACKUP_ROOT}/${TIMESTAMP}"

ALFRESCO_VOLUME="${ALFRESCO_VOLUME:-alfresco_alf-repo-data}"
ALFRESCO_PG_CONTAINER="${ALFRESCO_PG_CONTAINER:-alfresco-postgres-1}"
ALFRESCO_DB_USER="${ALFRESCO_DB_USER:-alfresco}"
ALFRESCO_DB_NAME="${ALFRESCO_DB_NAME:-alfresco}"

APP_PG_CONTAINER="${APP_PG_CONTAINER:-registro-documental-postgres}"
APP_DB_USER="${APP_DB_USER:-${DATABASE_USER:-registro_app}}"
APP_DB_NAME="${APP_DB_NAME:-${DATABASE_NAME:-registro_documental}}"

mkdir -p "${TARGET_DIR}"

echo "[1/3] Respaldando ContentStore de Alfresco (${ALFRESCO_VOLUME})..."
docker run --rm \
  -v "${ALFRESCO_VOLUME}:/source:ro" \
  -v "$(cd "${TARGET_DIR}" && pwd):/backup" \
  alpine:3.20 \
  tar -czf /backup/alfresco-contentstore.tar.gz -C /source contentstore

echo "[2/3] Respaldando PostgreSQL de Alfresco (${ALFRESCO_PG_CONTAINER})..."
docker exec "${ALFRESCO_PG_CONTAINER}" \
  pg_dump -U "${ALFRESCO_DB_USER}" -d "${ALFRESCO_DB_NAME}" -Fc \
  > "${TARGET_DIR}/alfresco-db.dump"

echo "[3/3] Respaldando PostgreSQL de Registro Documental (${APP_PG_CONTAINER})..."
docker exec "${APP_PG_CONTAINER}" \
  pg_dump -U "${APP_DB_USER}" -d "${APP_DB_NAME}" -Fc \
  > "${TARGET_DIR}/registro-documental-db.dump"

echo "Generando checksums SHA-256..."
(cd "${TARGET_DIR}" && sha256sum alfresco-contentstore.tar.gz alfresco-db.dump registro-documental-db.dump > SHA256SUMS)

if [[ "${RETENTION_DAYS}" =~ ^[0-9]+$ ]] && [[ "${RETENTION_DAYS}" -gt 0 ]]; then
  echo "Limpiando respaldos mayores a ${RETENTION_DAYS} días..."
  find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime "+${RETENTION_DAYS}" -exec rm -rf {} +
fi

echo "Backup completado en: ${TARGET_DIR}"
