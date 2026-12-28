# shellcheck shell=bash
# Preguntas del instalador. Las respuestas se guardan (sin contraseñas de
# administrador) para proponerlas la próxima vez.

detect_ip() {
  ip -4 route get 1.1.1.1 2>/dev/null | awk '{ for (i = 1; i < NF; i++) if ($i == "src") { print $(i + 1); exit } }'
}

saved() { local value; value="$(cfg "$1")"; printf '%s' "${value:-$2}"; }

ask_mode() {
  ui_menu MODE "¿Cómo desea instalar?" "$(saved MODE recomendada)" \
    recomendada "Todo en este equipo, acceso por IP (lo más fácil)" \
    avanzada "Dominio, HTTPS, base de datos o Alfresco externos"
}

ask_access() {
  ACCESS=ip
  if [[ "${MODE}" == avanzada ]]; then
    ui_menu ACCESS "¿Cómo entrarán los usuarios al sistema?" "$(saved ACCESS ip)" \
      ip "Con la dirección IP del equipo (http)" \
      dominio "Con un nombre de dominio, sin candado (http)" \
      certificado "Con dominio y HTTPS: ya tengo el certificado" \
      letsencrypt "Con dominio y HTTPS gratuito (Let's Encrypt)"
  fi
  if [[ "${ACCESS}" == ip ]]; then
    ui_input HOST "Dirección IP de este equipo en la red.\nSi es correcta, solo presione Enter." \
      "$(saved HOST "$(detect_ip)")" valid_host
  else
    ui_input HOST "Nombre de dominio (ejemplo: documentos.miempresa.bo)" "$(saved HOST "")" valid_domain
  fi
  if [[ "${ACCESS}" == certificado ]]; then
    ui_input CERT_FILE "Ruta del archivo del certificado (fullchain.pem)" "$(saved CERT_FILE "")" valid_file
    ui_input KEY_FILE "Ruta de la llave privada (privkey.pem)" "$(saved KEY_FILE "")" valid_file
  elif [[ "${ACCESS}" == letsencrypt ]]; then
    ui_input CERT_EMAIL "Correo para avisos del certificado" "$(saved CERT_EMAIL "")" valid_email
  fi
}

ask_alfresco() {
  ALFRESCO=local
  [[ "${MODE}" != avanzada ]] || ui_menu ALFRESCO "¿Qué Alfresco usará?" "$(saved ALFRESCO local)" \
    local "Instalarlo en este equipo" externo "Conectar a uno que ya existe"
  [[ "${ALFRESCO}" == externo ]] || return 0
  ui_input ALF_URL "Dirección de Alfresco (ejemplo: http://10.0.0.5:8080)" "$(saved ALF_URL "")" valid_url
  ui_input ALF_USER "Usuario administrador de Alfresco" "$(saved ALF_USER admin)" valid_name
  ui_password ALF_PASS "Contraseña de ese usuario de Alfresco"
}

ask_database() {
  DB_MODE=propia
  if [[ "$(cfg INSTALLED)" == true ]]; then
    DB_MODE="$(cfg DB_MODE)" # cambiar de base ocultaría los datos ya registrados
  elif [[ "${MODE}" == avanzada ]]; then
    local options=(propia "Una base propia del sistema (recomendado)")
    [[ "${ALFRESCO}" != local ]] || options+=(alfresco "Usar el PostgreSQL de Alfresco (ahorra memoria)")
    options+=(externa "Un servidor PostgreSQL que ya existe")
    ui_menu DB_MODE "¿Dónde guardará sus datos el sistema?" "$(saved DB_MODE propia)" "${options[@]}"
  fi
  [[ "${DB_MODE}" == externa ]] || return 0
  ui_input DB_HOST "Dirección del servidor PostgreSQL" "$(saved DB_HOST "")" valid_host
  ui_input DB_PORT "Puerto de PostgreSQL" "$(saved DB_PORT 5432)" valid_port
  ui_input DB_NAME "Nombre de la base de datos (ya creada)" "$(saved DB_NAME registro_documental)" valid_ident
  ui_input DB_USER "Usuario de la base de datos" "$(saved DB_USER registro_app)" valid_ident
  ui_password DB_PASS "Contraseña de la base de datos"
  ui_menu DB_SSL "¿El servidor exige conexión cifrada (SSL)?" "$(saved DB_SSL false)" \
    false "No" true "Sí, con certificado válido" no-verify "Sí, con certificado propio"
}

ask_keycloak() {
  ui_input KC_URL "Dirección de Keycloak (el servidor de usuarios y contraseñas).\nEjemplo: https://autenticacion.endecorani.bo" \
    "$(saved KC_URL https://autenticacion.endecorani.bo)" valid_url
  KC_URL="${KC_URL%/}"
  ui_input KC_REALM "Nombre del realm" "$(saved KC_REALM ende-corani)" valid_name
  ui_menu KC_AUTO "¿Cómo configurar Keycloak?" "$(saved KC_AUTO auto)" \
    auto "Que lo haga el instalador (necesita el administrador de Keycloak)" \
    manual "Ya está configurado: voy a pegar el secreto"
  if [[ "${KC_AUTO}" == manual ]]; then
    ui_password KC_SECRET "Secreto del cliente registro-documental-admin"
    return 0
  fi
  ui_input KC_ADMIN "Usuario administrador de Keycloak (realm master)" "$(saved KC_ADMIN admin)" valid_name
  ui_password KC_ADMIN_PASS "Contraseña del administrador de Keycloak (no se guarda)"
  ui_input APP_USER "Usuario del primer administrador del sistema" "$(saved APP_USER administrador)" valid_name
  ui_input APP_EMAIL "Correo de ese administrador" "$(saved APP_EMAIL "${APP_USER}@endecorani.bo")" valid_email
}

summary_text() {
  local scheme=http db alf
  [[ "${ACCESS}" != certificado && "${ACCESS}" != letsencrypt ]] || scheme=https
  case "${DB_MODE}" in
    propia) db="propia, en este equipo" ;;
    alfresco) db="en el PostgreSQL de Alfresco" ;;
    *) db="${DB_HOST}:${DB_PORT}" ;;
  esac
  alf="se instala en este equipo"
  [[ "${ALFRESCO}" == local ]] || alf="${ALF_URL}"
  printf 'Revise antes de instalar:\n\nDirección del sistema: %s://%s\nBase de datos: %s\nAlfresco: %s\nKeycloak: %s (realm %s)\n\n¿Es correcto?' \
    "${scheme}" "${HOST}" "${db}" "${alf}" "${KC_URL}" "${KC_REALM}"
}

save_answers() {
  local key
  for key in MODE ACCESS HOST CERT_FILE KEY_FILE CERT_EMAIL ALFRESCO ALF_URL ALF_USER \
    DB_MODE DB_HOST DB_PORT DB_NAME DB_USER DB_SSL KC_URL KC_REALM KC_AUTO KC_ADMIN APP_USER APP_EMAIL; do
    [[ -z "${!key:-}" ]] || cfg_set "${key}" "${!key}"
  done
}

ask_all() {
  while true; do
    ask_mode
    ask_access
    ask_alfresco
    ask_database
    ask_keycloak
    save_answers
    if ui_yesno "$(summary_text)"; then break; fi
  done
}
