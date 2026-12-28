# shellcheck shell=bash
# Menús en consola. Usa whiptail y, si no está, preguntas simples.
# Una variable RD_<NOMBRE> responde la pregunta sin mostrarla (instalación desatendida).

UI_TITLE="ENDE Registro Documental"

has_whiptail() { command -v whiptail >/dev/null && [[ -t 0 && -t 1 ]]; }

cancelled() { die "Instalación cancelada. No se perdió nada; ejecute de nuevo cuando quiera."; }

ui_msg() {
  if [[ -n "${RD_DESATENDIDO:-}" ]]; then
    printf '%b\n' "$1"
  elif has_whiptail; then
    # --scrolltext obliga a pulsar Tab antes de Enter: solo para textos largos
    local scroll=()
    (($(printf '%b\n' "$1" | fold -w 72 | wc -l) <= 16)) || scroll=(--scrolltext)
    whiptail --title "${UI_TITLE}" ${scroll[@]+"${scroll[@]}"} --msgbox "$1" 22 76
  else
    printf '\n%b\n\n' "$1"
    read -r -p "Presione Enter para continuar... " _ || true
  fi
}

# ui_yesno "pregunta" : 0 = sí
ui_yesno() {
  [[ -z "${RD_DESATENDIDO:-}" ]] || return 0
  if has_whiptail; then
    whiptail --title "${UI_TITLE}" --yes-button "Sí" --no-button "No" --yesno "$1" 20 76
  else
    local reply
    printf '\n%b\n' "$1"
    read -r -p "¿Sí o no? [s/n]: " reply || cancelled
    [[ "${reply}" =~ ^[sS] ]]
  fi
}

# ui_input VARIABLE "pregunta" [sugerido] [validador]
ui_input() {
  local __var="$1" prompt="$2" default="${3:-}" check="${4:-not_empty}" value preset="RD_$1"
  while true; do
    if [[ -n "${!preset:-}" || -n "${RD_DESATENDIDO:-}" ]]; then
      value="${!preset:-${default}}"
    elif has_whiptail; then
      value="$(whiptail --title "${UI_TITLE}" --inputbox "${prompt}" 14 76 "${default}" 3>&1 1>&2 2>&3)" || cancelled
    else
      printf '\n%b\n' "${prompt}"
      read -r -p "[${default}]: " value || cancelled
      value="${value:-${default}}"
    fi
    if "${check}" "${value}"; then break; fi
    [[ -z "${!preset:-}${RD_DESATENDIDO:-}" ]] || die "Valor no válido para ${__var}: «${value}»"
    ui_msg "El dato «${value}» no es válido. Revíselo e intente otra vez."
  done
  printf -v "${__var}" '%s' "${value}"
}

# ui_password VARIABLE "pregunta"
ui_password() {
  local __var="$1" prompt="$2" value="" preset="RD_$1"
  while [[ -z "${value}" ]]; do
    if [[ -n "${!preset:-}" ]]; then
      value="${!preset}"
    elif [[ -n "${RD_DESATENDIDO:-}" ]]; then
      die "Falta la contraseña RD_${__var}."
    elif has_whiptail; then
      value="$(whiptail --title "${UI_TITLE}" --passwordbox "${prompt}" 12 76 3>&1 1>&2 2>&3)" || cancelled
    else
      printf '\n%b\n' "${prompt}"
      read -r -s -p "Contraseña (no se ve al escribir): " value || cancelled
      echo
    fi
    if [[ "${value}" == *"'"* ]]; then
      [[ -z "${!preset:-}" ]] || die "La contraseña no puede contener comillas simples."
      ui_msg "La contraseña no puede contener comillas simples (')."
      value=""
    fi
  done
  printf -v "${__var}" '%s' "${value}"
}

# ui_menu VARIABLE "pregunta" sugerido etiqueta1 "texto1" etiqueta2 "texto2" ...
ui_menu() {
  local __var="$1" prompt="$2" default="$3" value preset="RD_$1"
  shift 3
  local options=("$@") i
  if [[ -n "${!preset:-}" || -n "${RD_DESATENDIDO:-}" ]]; then
    value="${!preset:-${default}}"
  elif has_whiptail; then
    value="$(whiptail --title "${UI_TITLE}" --default-item "${default}" --menu "${prompt}" \
      20 76 $((${#options[@]} / 2)) "${options[@]}" 3>&1 1>&2 2>&3)" || cancelled
  else
    printf '\n%b\n' "${prompt}"
    for ((i = 0; i < ${#options[@]}; i += 2)); do
      printf '  %s) %s\n' "${options[i]}" "${options[i + 1]}"
    done
    read -r -p "Elija una opción [${default}]: " value || cancelled
    value="${value:-${default}}"
  fi
  for ((i = 0; i < ${#options[@]}; i += 2)); do
    if [[ "${options[i]}" == "${value}" ]]; then
      printf -v "${__var}" '%s' "${value}"
      return 0
    fi
  done
  [[ -z "${!preset:-}${RD_DESATENDIDO:-}" ]] || die "Opción no válida para ${__var}: «${value}»"
  ui_menu "${__var}" "${prompt}" "${default}" "${options[@]}"
}

not_empty() { [[ -n "$1" ]]; }
valid_url() { [[ "$1" =~ ^https?://[A-Za-z0-9._-]+(:[0-9]+)?(/[A-Za-z0-9._/-]*)?$ && ! "$1" =~ //(localhost|127\.) ]]; }
valid_host() { [[ "$1" =~ ^[A-Za-z0-9.-]+$ && "$1" != localhost && ! "$1" =~ ^127\. ]]; }
valid_domain() { valid_host "$1" && [[ "$1" == *.* && "$1" =~ [A-Za-z] ]]; }
valid_email() { [[ "$1" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[A-Za-z]+$ ]]; }
valid_port() { [[ "$1" =~ ^[0-9]+$ ]] && (($1 > 0 && $1 < 65536)); }
valid_name() { [[ "$1" =~ ^[A-Za-z0-9._-]+$ ]]; }
valid_ident() { [[ "$1" =~ ^[a-z_][a-z0-9_]*$ ]]; }
valid_file() { [[ -r "$1" ]]; }
