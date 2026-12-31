#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Estado de todos los contenedores del equipo. Solo consulta: no cambia nada.
#
#   ./infrastructure/scripts/docker-estado.sh [opción]
#
#   todos      Todos, con los que fallan, su consumo y el disco (por defecto)
#   caidos     Solo los apagados o que no responden
#   registro   Últimas líneas de uno: registro <contenedor>
# =============================================================================

fail() { echo "[docker] ERROR: $*" >&2; exit 1; }
ayuda() { sed -n '4,12p' "${BASH_SOURCE[0]}"; }

FORMATO='table {{.Names}}\t{{.Status}}\t{{.Label "com.docker.compose.project"}}'

caidos() {
  local filas
  filas="$(docker ps -a --filter status=exited --filter status=dead \
    --filter status=restarting --filter status=created --filter status=paused \
    --format "${FORMATO}")"
  echo "== Apagados o reiniciándose =="
  if [[ "$(wc -l <<<"${filas}")" -gt 1 ]]; then echo "${filas}"; else echo "  Ninguno."; fi
  echo
  echo "== Encendidos que no responden =="
  filas="$(docker ps --filter health=unhealthy --format "${FORMATO}")"
  if [[ "$(wc -l <<<"${filas}")" -gt 1 ]]; then echo "${filas}"; else echo "  Ninguno."; fi
}

todos() {
  echo "== Encendidos =="
  docker ps --format "${FORMATO}"
  echo
  caidos
  echo
  echo "== Consumo =="
  if [[ -n "$(docker ps -q)" ]]; then
    docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}'
  else
    echo "  No hay contenedores encendidos."
  fi
  echo
  echo "== Disco de Docker =="
  docker system df
}

opcion="${1:-todos}"
case "${opcion}" in
  -h | --help | ayuda) ayuda; exit 0 ;;
  todos | caidos) ;;
  registro) [[ -n "${2:-}" ]] || fail "Indica el contenedor: $0 registro <contenedor>" ;;
  *) ayuda >&2; fail "Opción desconocida: ${opcion}" ;;
esac

command -v docker >/dev/null || fail "Docker no está instalado."
docker info >/dev/null 2>&1 || fail "Sin acceso a Docker: prueba con sudo o revisa que el servicio esté encendido."

case "${opcion}" in
  registro) docker logs --tail 150 "$2" ;;
  *) "${opcion}" ;;
esac
