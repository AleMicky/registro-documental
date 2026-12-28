# shellcheck shell=bash
# HTTPS: certificados y configuración de Nginx. En modo HTTP no hace nada.

NGINX_DIR="${REPO_ROOT}/infrastructure/nginx"

write_https_conf() {
  mkdir -p "${NGINX_DIR}/generated"
  sed "s/__HOST__/${HOST}/g" infrastructure/installer/compose/https.conf.template \
    >"${NGINX_DIR}/generated/default.conf"
}

install_own_cert() {
  openssl x509 -in "${CERT_FILE}" -noout -checkend 0 >>"${LOG_FILE}" 2>&1 ||
    die "El certificado no es válido o ya venció: ${CERT_FILE}"
  [[ "$(openssl x509 -in "${CERT_FILE}" -noout -pubkey)" == "$(openssl pkey -in "${KEY_FILE}" -pubout 2>>"${LOG_FILE}")" ]] ||
    die "La llave privada no corresponde al certificado."
  mkdir -p "${NGINX_DIR}/certs"
  install -m 644 "${CERT_FILE}" "${NGINX_DIR}/certs/fullchain.pem"
  install -m 600 "${KEY_FILE}" "${NGINX_DIR}/certs/privkey.pem"
}

request_letsencrypt() {
  command -v certbot >/dev/null || {
    apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y certbot
  }
  mkdir -p "${NGINX_DIR}/certs"
  local certs="${NGINX_DIR}/certs" live="/etc/letsencrypt/live/${HOST}"
  local container=registro-documental-nginx-prod
  local deploy="cp -L ${live}/fullchain.pem ${live}/privkey.pem '${certs}/'"
  # Certbot guarda estos ganchos y renueva solo, deteniendo Nginx unos segundos
  certbot certonly --standalone --non-interactive --agree-tos --keep-until-expiring \
    -m "${CERT_EMAIL}" -d "${HOST}" \
    --pre-hook "docker stop ${container} || true" \
    --post-hook "docker start ${container} || true" \
    --deploy-hook "${deploy}"
  cp -L "${live}/fullchain.pem" "${live}/privkey.pem" "${certs}/"
}

setup_https() {
  case "${ACCESS}" in
    certificado)
      install_own_cert
      write_https_conf
      ;;
    letsencrypt)
      run_step "Obteniendo el certificado gratuito" request_letsencrypt
      write_https_conf
      ;;
  esac
}
