# shellcheck shell=bash
# Genera el archivo .env. Las claves ya existentes nunca se reemplazan.

random_secret() { openssl rand -hex 16; }

is_placeholder() { [[ -z "$1" || "$1" == *CAMBIAR_* ]]; }

# keep_secret CLAVE [valor-inicial]
keep_secret() {
  local current
  current="$(env_get "${ENV_FILE}" "$1")"
  if is_placeholder "${current}" || [[ "${current}" == registro_dev_2026 ]]; then
    env_set "${ENV_FILE}" "$1" "${2:-$(random_secret)}"
  fi
}

# Sin .env, una base ya creada quedaría inaccesible con claves nuevas
guard_orphan_volumes() {
  [[ ! -f "${ENV_FILE}" ]] || return 0
  if docker volume ls -q | grep -Eq '(_registro_documental_prod_data|^alfresco_postgres-data)$'; then
    die "Ya existen datos de una instalación anterior, pero falta el archivo .env con sus claves.
Recupere el .env de su respaldo y cópielo en ${REPO_ROOT}."
  fi
}

prepare_env_file() {
  guard_orphan_volumes
  if [[ -f "${ENV_FILE}" ]]; then
    cp -p "${ENV_FILE}" "${STATE_DIR}/env.$(date +%Y%m%d_%H%M%S).bak"
  else
    cp .env.example "${ENV_FILE}"
  fi
  chmod 600 "${ENV_FILE}"
}

set_env() { env_set "${ENV_FILE}" "$1" "$2"; }

write_env() {
  local scheme=http overrides=""
  [[ "${ACCESS}" != certificado && "${ACCESS}" != letsencrypt ]] || scheme=https
  prepare_env_file

  set_env NODE_ENV production
  set_env WEB_ORIGIN "${scheme}://${HOST}"
  set_env SERVER_NAME "${HOST}"
  set_env BIND_IP_OPENSEARCH_DASHBOARDS 127.0.0.1
  set_env KEYCLOAK_URL "${KC_URL}"
  set_env KEYCLOAK_REALM "${KC_REALM}"
  [[ "${KC_AUTO}" != manual ]] || set_env KEYCLOAK_ADMIN_CLIENT_SECRET "${KC_SECRET}"

  if [[ "${ALFRESCO}" == local ]]; then
    set_env ALFRESCO_URL "http://host.docker.internal:8080"
    set_env ALFRESCO_SHARE_URL "http://${HOST}:8080/share"
    set_env SHARE_CSRF_ORIGIN "http://${HOST}:8080"
    set_env ALFRESCO_USERNAME admin
  else
    set_env ALFRESCO_URL "${ALF_URL%/}"
    set_env ALFRESCO_SHARE_URL "${ALF_URL%/}/share"
    set_env ALFRESCO_USERNAME "${ALF_USER}"
    set_env ALFRESCO_PASSWORD "${ALF_PASS}"
  fi
  keep_secret ALFRESCO_DB_PASSWORD
  keep_secret ALFRESCO_SHARED_SECRET
  keep_secret ACTIVEMQ_ADMIN_PASSWORD

  case "${DB_MODE}" in
    propia)
      keep_secret DATABASE_PASSWORD
      set_env DATABASE_HOST_PROD postgres
      set_env DATABASE_PORT_PROD 5432
      ;;
    alfresco)
      keep_secret DATABASE_PASSWORD
      set_env DATABASE_HOST_PROD postgres
      set_env DATABASE_PORT_PROD 5432
      overrides="infrastructure/installer/compose/db-alfresco.yml"
      ;;
    externa)
      set_env DATABASE_HOST_PROD "${DB_HOST}"
      set_env DATABASE_PORT_PROD "${DB_PORT}"
      set_env DATABASE_NAME "${DB_NAME}"
      set_env DATABASE_USER "${DB_USER}"
      set_env DATABASE_PASSWORD "${DB_PASS}"
      set_env DATABASE_SSL "${DB_SSL}"
      overrides="infrastructure/installer/compose/db-externa.yml"
      ;;
  esac

  [[ "${scheme}" != https ]] || overrides+=" infrastructure/installer/compose/https.yml"
  set_env APP_COMPOSE_OVERRIDES "${overrides# }"
}
