# shellcheck shell=bash
# Revisión del equipo e instalación de Docker y herramientas.

require_root() {
  [[ "$(id -u)" -eq 0 || -n "${RD_SIN_ROOT:-}" ]] ||
    die "Ejecute el instalador con permisos de administrador:  sudo ./instalar.sh"
}

install_tools() {
  local missing=() tool
  for tool in curl jq openssl; do
    command -v "${tool}" >/dev/null || missing+=("${tool}")
  done
  command -v whiptail >/dev/null || missing+=(whiptail)
  [[ ${#missing[@]} -gt 0 ]] || return 0
  if ! command -v apt-get >/dev/null; then
    [[ "${missing[*]}" == whiptail ]] && return 0
    die "Faltan estas herramientas: ${missing[*]}. El instalador las agrega solo en Ubuntu o Debian."
  fi
  run_step "Instalando herramientas necesarias" bash -c \
    'apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y "$@"' _ "${missing[@]}" ca-certificates
}

install_docker_apt() {
  # shellcheck source=/dev/null
  . /etc/os-release
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL "https://download.docker.com/linux/${ID}/gpg" -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" \
    >/etc/apt/sources.list.d/docker.list
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y docker-ce docker-ce-cli containerd.io \
    docker-buildx-plugin docker-compose-plugin
}

ensure_docker() {
  if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
    command -v apt-get >/dev/null || die "Instale Docker con el plugin Compose y vuelva a ejecutar."
    ui_yesno "Este equipo no tiene Docker (el programa que hace funcionar el sistema).\n\n¿Instalarlo ahora?" || cancelled
    run_step "Instalando Docker" install_docker_apt
  fi
  if command -v systemctl >/dev/null && [[ "$(id -u)" -eq 0 ]]; then
    systemctl enable --now docker >>"${LOG_FILE}" 2>&1 || true
  fi
  docker info >/dev/null 2>&1 || die "Docker está instalado pero no responde. Reinicie el equipo y vuelva a intentar."
  local version
  version="$(docker compose version --short)"
  [[ "$(printf '%s\n2.24.4\n' "${version#v}" | sort -V | head -n 1)" == 2.24.4 ]] ||
    die "Docker Compose ${version} es muy antiguo; se necesita 2.24.4 o superior."
}

check_machine() {
  curl -sS -m 15 -o /dev/null https://registry-1.docker.io/v2/ 2>>"${LOG_FILE}" ||
    die "No hay conexión a internet. El instalador necesita descargar los programas."
}

# check_resources local|externo
check_resources() {
  local mem_gb disk_gb min_mem=4 min_disk=15 warnings=""
  if [[ "$1" == local ]]; then
    min_mem=12
    min_disk=40
  fi
  mem_gb="$(awk '/MemTotal/ { printf "%d", $2 / 1024 / 1024 + 0.5 }' /proc/meminfo)"
  disk_gb="$(df -Pk "${REPO_ROOT}" | awk 'NR == 2 { printf "%d", $4 / 1024 / 1024 }')"
  ((mem_gb >= min_mem)) || warnings+="- Memoria: ${mem_gb} GB (recomendado: ${min_mem} GB o más)\n"
  ((disk_gb >= min_disk)) || warnings+="- Disco libre: ${disk_gb} GB (recomendado: ${min_disk} GB o más)\n"
  [[ -z "${warnings}" ]] || ui_yesno "El equipo es más pequeño de lo recomendado:\n\n${warnings}\nPuede fallar o ir muy lento. ¿Continuar de todos modos?" || cancelled
}

port_busy() { command -v ss >/dev/null && [[ -n "$(ss -Hltn "sport = :$1")" ]]; }

# Solo en una instalación nueva: en las siguientes los puertos los usa el propio sistema
check_ports() {
  [[ "$(cfg INSTALLED)" != true ]] || return 0
  local port busy=""
  for port in "$@"; do
    if port_busy "${port}" && [[ -z "$(docker ps -q --filter "publish=${port}")" ]]; then
      busy+=" ${port}"
    fi
  done
  [[ -z "${busy}" ]] || die "Otro programa está usando los puertos:${busy}. Deténgalo (por ejemplo Apache o Nginx) y vuelva a intentar."
}
