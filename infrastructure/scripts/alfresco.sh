#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Estado y arranque de Alfresco. Ninguna opción borra datos.
#
#   ./infrastructure/scripts/alfresco.sh [opción]
#
#   estado      Contenedores, respuesta de Alfresco, memoria y disco (por defecto)
#   levantar    Arranca lo que esté caído; lo que ya funciona no se toca
#   reiniciar   Reinicia todos los contenedores de Alfresco
#   recrear     Vuelve a crear los contenedores; conserva documentos y bases
#   registro    Últimas líneas del registro: registro [servicio]
# =============================================================================

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${REPO_ROOT}"

ESPERA_SEGUNDOS=600
AJUSTES_SERVIDOR=infrastructure/installer/compose/alfresco.yml

log() { echo "[alfresco] $*"; }
fail() { echo "[alfresco] ERROR: $*" >&2; exit 1; }
ayuda() { sed -n '4,14p' "${BASH_SOURCE[0]}"; }

archivos=(-f infrastructure/alfresco/docker-compose.yml)
compose() { docker compose --env-file .env "${archivos[@]}" "$@"; }

# Se usan los mismos archivos con que se creó: en desarrollo no lleva los
# ajustes del servidor. Si no hay contenedores, se asume que es el servidor.
elegir_archivos() {
  local id usados=""
  id="$(compose ps -a -q alfresco)"
  [[ -z "${id}" ]] || usados="$(docker inspect "${id}" \
    --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}')"
  if [[ -z "${usados}" || "${usados}" == *"${AJUSTES_SERVIDOR}"* ]]; then
    archivos+=(-f "${AJUSTES_SERVIDOR}")
  fi
}

salud() {
  local id
  id="$(compose ps -a -q alfresco)"
  [[ -n "${id}" ]] || { echo "sin crear"; return; }
  docker inspect "${id}" --format \
    '{{if ne .State.Status "running"}}{{.State.Status}}{{else if .State.Health}}{{.State.Health.Status}}{{else}}running{{end}}'
}

# Los que no están funcionando, con el motivo que da Docker.
mostrar_caidos() {
  local id nombre estado codigo oom detalle
  for id in $(compose ps -a -q); do
    IFS='|' read -r nombre estado codigo oom < <(docker inspect "${id}" --format \
      '{{index .Config.Labels "com.docker.compose.service"}}|{{.State.Status}}|{{.State.ExitCode}}|{{.State.OOMKilled}}')
    [[ "${estado}" != running ]] || continue
    detalle="código ${codigo}"
    if [[ "${oom}" == true ]]; then
      detalle+=", se quedó sin memoria"
    elif [[ "${codigo}" == 137 ]]; then
      detalle+=", cerrado a la fuerza (puede ser falta de memoria)"
    fi
    echo "  CAÍDO ${nombre}: ${estado} (${detalle})"
  done
}

estado() {
  echo "== Contenedores =="
  compose ps -a --format 'table {{.Service}}\t{{.Status}}'
  mostrar_caidos
  echo
  echo "== Alfresco =="
  case "$(salud)" in
    healthy) echo "  Funciona y responde." ;;
    starting) echo "  Arrancando: puede tardar varios minutos." ;;
    unhealthy) echo "  Encendido, pero no responde. Mira: $0 registro" ;;
    *) echo "  Apagado. Para arrancarlo: $0 levantar" ;;
  esac
  echo
  echo "== Memoria =="
  free -h
  echo
  echo "== Disco =="
  df -h "$(docker info --format '{{.DockerRootDir}}')" 2>/dev/null || df -h /
}

esperar() {
  local fin=$((SECONDS + ESPERA_SEGUNDOS)) actual
  log "Esperando a que Alfresco responda (hasta $((ESPERA_SEGUNDOS / 60)) minutos; Ctrl+C no lo detiene)..."
  while ((SECONDS < fin)); do
    actual="$(salud)"
    case "${actual}" in
      healthy) log "Listo: Alfresco responde."; return ;;
      exited | dead) fail "Alfresco se volvió a caer. Mira: $0 registro" ;;
    esac
    sleep 5
  done
  fail "Alfresco aún no responde (${actual}). Mira: $0 registro"
}

confirmar() {
  local respuesta
  read -r -p "$1 [s/N] " respuesta || respuesta=""
  [[ "${respuesta}" =~ ^[sS]([iIíÍ])?$ ]] || { log "Cancelado: no se cambió nada."; exit 0; }
}

opcion="${1:-estado}"
case "${opcion}" in
  -h | --help | ayuda) ayuda; exit 0 ;;
  estado | levantar | reiniciar | recrear | registro) ;;
  *) ayuda >&2; fail "Opción desconocida: ${opcion}" ;;
esac

command -v docker >/dev/null || fail "Docker no está instalado."
docker compose version >/dev/null 2>&1 || fail "Falta el plugin 'docker compose'."
docker info >/dev/null 2>&1 || fail "Sin acceso a Docker: prueba con sudo o revisa que el servicio esté encendido."
[[ -f .env ]] || fail "No existe .env en ${REPO_ROOT}."
elegir_archivos

case "${opcion}" in
  estado) estado ;;
  levantar)
    compose up -d --no-recreate
    esperar
    ;;
  reiniciar)
    confirmar "Alfresco dejará de responder unos minutos. ¿Reiniciar?"
    compose restart
    esperar
    ;;
  recrear)
    confirmar "Se crearán de nuevo los contenedores (los datos se conservan) y Alfresco dejará de responder unos minutos. ¿Continuar?"
    compose up -d --force-recreate
    esperar
    ;;
  registro) compose logs --tail 150 "${2:-alfresco}" ;;
esac
