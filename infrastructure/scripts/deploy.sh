#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Despliegue en el servidor (ejecutar dentro del repositorio clonado)
#
#   ./infrastructure/scripts/deploy.sh [opciones]
#
#   --pull       Actualiza el código (git pull --ff-only) antes de desplegar
#   --backup     Respalda Alfresco y las bases antes de actualizar
#   --alfresco   Levanta o actualiza también el stack de Alfresco
# =============================================================================

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${REPO_ROOT}"

log() { echo "[deploy] $*"; }
fail() { echo "[deploy] ERROR: $*" >&2; exit 1; }

PULL=false
BACKUP=false
ALFRESCO=false
for arg in "$@"; do
  case "${arg}" in
    --pull) PULL=true ;;
    --backup) BACKUP=true ;;
    --alfresco) ALFRESCO=true ;;
    -h | --help) sed -n '4,12p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) fail "Opción desconocida: ${arg} (usa --help)" ;;
  esac
done

command -v docker >/dev/null || fail "Docker no está instalado."
docker compose version >/dev/null 2>&1 || fail "Falta el plugin 'docker compose'."
docker info >/dev/null 2>&1 || fail "Sin acceso a Docker (¿servicio detenido o usuario fuera del grupo 'docker'?)."

if [[ "${PULL}" == true ]]; then
  log "Actualizando código..."
  git pull --ff-only
  # Reinicia con la versión recién descargada del script, ya sin --pull
  args=()
  for arg in "$@"; do [[ "${arg}" == --pull ]] || args+=("${arg}"); done
  exec bash "${REPO_ROOT}/infrastructure/scripts/deploy.sh" ${args[@]+"${args[@]}"}
fi

[[ -f .env ]] || fail "No existe .env. Créalo con: cp .env.example .env"

if grep -qE '^[A-Z_]+=.*CAMBIAR_' .env; then
  echo "Variables sin completar en .env:" >&2
  grep -E '^[A-Z_]+=.*CAMBIAR_' .env | cut -d= -f1 >&2
  fail "Completa esos valores antes de desplegar."
fi

for var in WEB_ORIGIN ALFRESCO_URL ALFRESCO_SHARE_URL; do
  if grep -qE "^${var}=.*(localhost|127\.0\.0\.1)" .env; then
    log "AVISO: ${var} apunta a localhost; en el servidor normalmente no funciona."
  fi
done

# Ajustes propios de este servidor (base externa, HTTPS), escritos por el instalador
app_files=(-f docker-compose.prod.yml)
for extra in $(sed -n "s/^APP_COMPOSE_OVERRIDES=//p" .env | tr -d "'\""); do
  app_files+=(-f "${extra}")
done
app() { docker compose --env-file .env "${app_files[@]}" "$@"; }
alfresco() {
  docker compose --env-file .env -f infrastructure/alfresco/docker-compose.yml \
    -f infrastructure/installer/compose/alfresco.yml "$@"
}

app config --quiet || fail "docker-compose.prod.yml o .env no son válidos."

if [[ "${BACKUP}" == true ]]; then
  log "Respaldando antes de actualizar..."
  APP_PG_CONTAINER=registro-documental-postgres-prod \
    bash infrastructure/scripts/backup-all.sh || fail "El respaldo falló; no se despliega."
fi

if [[ "${ALFRESCO}" == true ]]; then
  log "Levantando Alfresco (puede tardar varios minutos en estar listo)..."
  alfresco up -d --build
fi

# Compilar primero: si falla, la versión en marcha sigue funcionando
log "Compilando imágenes..."
app build

log "Levantando la aplicación y esperando a que esté sana..."
if ! app up -d --remove-orphans --wait --wait-timeout 300; then
  app ps
  app logs --tail 50
  fail "La aplicación no quedó sana; revisa los logs de arriba."
fi

app ps
log "Despliegue completado."
