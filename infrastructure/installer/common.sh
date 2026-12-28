# shellcheck shell=bash
# Utilidades comunes: registro, archivo .env y llamadas a Docker Compose.

ENV_FILE="${REPO_ROOT}/.env"
STATE_DIR="${REPO_ROOT}/.installer"
STATE_FILE="${STATE_DIR}/config"
LOG_FILE="${REPO_ROOT}/logs/instalador.log"

init_workspace() {
  mkdir -p "${STATE_DIR}" "${REPO_ROOT}/logs"
  touch "${STATE_FILE}" "${LOG_FILE}"
  chmod 700 "${STATE_DIR}"
  chmod 600 "${STATE_FILE}" "${LOG_FILE}"
}

log() { echo "$(date '+%F %T') $*" >>"${LOG_FILE}"; }
say() { echo "$*"; log "$*"; }

die() {
  log "ERROR: $*"
  printf '\nNo se pudo continuar.\n\n%s\n\n' "$*" >&2
  printf 'Detalle técnico: %s\n' "${LOG_FILE}" >&2
  exit 1
}

# run_step "Descripción" comando... : muestra avance y deja el detalle en el registro
run_step() {
  local title="$1" pid
  shift
  printf '  %s ' "${title}"
  log "PASO: ${title}"
  "$@" >>"${LOG_FILE}" 2>&1 &
  pid=$!
  while kill -0 "${pid}" 2>/dev/null; do
    printf '.'
    sleep 3
  done
  if wait "${pid}"; then
    echo ' listo'
  else
    echo ' FALLÓ'
    tail -n 15 "${LOG_FILE}" >&2
    die "Falló el paso «${title}». Puede volver a ejecutar sudo ./instalar.sh para reintentar."
  fi
}

# env_get ARCHIVO CLAVE
env_get() {
  [[ -f "$1" ]] || return 0
  local line
  line="$(grep -E "^$2=" "$1" | tail -n 1)" || return 0
  line="${line#*=}"
  if [[ "${line}" == \'*\' || "${line}" == \"*\" ]]; then
    line="${line:1:${#line}-2}"
  fi
  printf '%s' "${line}"
}

# env_set ARCHIVO CLAVE VALOR (reemplaza en su sitio o agrega al final)
env_set() {
  local file="$1" key="$2" value="$3" tmp
  [[ "${value}" != *"'"* && "${value}" != *$'\n'* ]] ||
    die "El valor de ${key} no puede contener comillas simples ni saltos de línea."
  [[ "${value}" =~ ^[A-Za-z0-9_./:@,+=-]*$ ]] || value="'${value}'"
  tmp="$(mktemp "${file}.XXXXXX")"
  KEY="${key}" LINE="${key}=${value}" awk '
    index($0, ENVIRON["KEY"] "=") == 1 { if (!done) print ENVIRON["LINE"]; done = 1; next }
    { print }
    END { if (!done) print ENVIRON["LINE"] }
  ' "${file}" >"${tmp}"
  chmod 600 "${tmp}"
  mv "${tmp}" "${file}"
}

cfg() { env_get "${STATE_FILE}" "$1"; }
cfg_set() { env_set "${STATE_FILE}" "$1" "$2"; }

# Devuelve la propiedad de los archivos al usuario que llamó a sudo
restore_owner() {
  [[ -n "${SUDO_USER:-}" ]] || return 0
  local path
  for path in "${ENV_FILE}" "${STATE_DIR}" "${REPO_ROOT}/logs" \
    "${REPO_ROOT}/backups" "${REPO_ROOT}/infrastructure/nginx/generated"; do
    [[ -e "${path}" ]] && chown -R "${SUDO_USER}:" "${path}"
  done
  return 0
}

app_compose() {
  local files=(-f docker-compose.prod.yml) extra
  for extra in $(env_get "${ENV_FILE}" APP_COMPOSE_OVERRIDES); do
    files+=(-f "${extra}")
  done
  docker compose --env-file .env "${files[@]}" "$@"
}

alfresco_compose() {
  docker compose --env-file .env \
    -f infrastructure/alfresco/docker-compose.yml \
    -f infrastructure/installer/compose/alfresco.yml "$@"
}
