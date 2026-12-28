# shellcheck shell=bash
# Comprobación final y resumen para la persona.

app_url() { env_get "${ENV_FILE}" WEB_ORIGIN; }

health_check() {
  local url
  url="$(app_url)"
  if [[ "${url}" == https://* ]]; then
    local host="${url#https://}" port
    port="$(env_get "${ENV_FILE}" HTTPS_PORT)"
    curl -fsSk -m 20 --resolve "${host}:${port:-443}:127.0.0.1" "https://${host}:${port:-443}/api/v1/health"
  else
    curl -fsS -m 20 "http://127.0.0.1:$(env_get "${ENV_FILE}" HTTP_PORT)/api/v1/health"
  fi
}

final_message() {
  local text user password
  user="$(cfg APP_USER)"
  password="$(cfg APP_USER_PASSWORD)"
  text="¡Instalación terminada!\n\nAbra en el navegador:  $(app_url)\n"
  if [[ -n "${password}" ]]; then
    text+="\nUsuario:     ${user}\nContraseña:  ${password}\n\nANÓTELA AHORA y cámbiela al entrar.\n"
  else
    text+="\nIngrese con su usuario de Keycloak.\n"
  fi
  text+="\nTodas las claves del sistema están en:\n${ENV_FILE}\nGuarde una copia de ese archivo en un lugar seguro.\n"
  text+="\nPara respaldar o actualizar:  sudo ./instalar.sh"
  ui_msg "${text}"
}
