# shellcheck shell=bash
# Configura Keycloak por su API: realm, clientes, roles y primer administrador.
# Se puede repetir: lo que ya existe se conserva.

KC_WEB_CLIENT=registro-documental-web
KC_ADMIN_CLIENT=registro-documental-admin
KC_APP_ROLES=(registro_admin registro_operador registro_consulta registro_reservado)

kc_login() {
  local body
  body="$(printf '%s' "${KC_ADMIN_PASS}" | curl -sS -m 30 \
    -d grant_type=password -d client_id=admin-cli \
    --data-urlencode "username=${KC_ADMIN}" --data-urlencode password@- \
    "${KC_URL}/realms/master/protocol/openid-connect/token" 2>>"${LOG_FILE}")" ||
    die "No se pudo conectar con Keycloak en ${KC_URL}. Revise la dirección."
  KC_TOKEN="$(jq -r '.access_token // empty' <<<"${body}" 2>/dev/null)" || KC_TOKEN=""
  [[ -n "${KC_TOKEN}" ]] || die "Keycloak rechazó el usuario o la contraseña del administrador."
}

# kc MÉTODO RUTA [json] : imprime la respuesta; el código queda en KC_STATUS
kc() {
  local method="$1" path="$2" data="${3:-}" out
  local args=(-sS -m 30 -X "${method}" -w '\n%{http_code}')
  [[ -z "${data}" ]] || args+=(-H 'Content-Type: application/json' --data-binary @-)
  out="$(printf '%s' "${data}" | curl "${args[@]}" \
    -H @<(printf 'Authorization: Bearer %s' "${KC_TOKEN}") "${KC_URL}/admin/realms${path}")" ||
    die "Se perdió la conexión con Keycloak."
  KC_STATUS="${out##*$'\n'}"
  KC_BODY="${out%$'\n'*}"
}

kc_expect() {
  kc "$@"
  [[ "${KC_STATUS}" =~ ^(2..|409)$ ]] || {
    log "Keycloak $1 $2 -> ${KC_STATUS} ${KC_BODY}"
    die "Keycloak respondió con error ${KC_STATUS} al configurar ($1 $2)."
  }
}

kc_client_id() {
  kc_expect GET "/${KC_REALM}/clients?clientId=$1"
  jq -r '.[0].id // empty' <<<"${KC_BODY}"
}

# kc_ensure_client clientId json
kc_ensure_client() {
  local id
  id="$(kc_client_id "$1")"
  if [[ -z "${id}" ]]; then
    kc_expect POST "/${KC_REALM}/clients" "$2"
  fi
}

kc_setup_realm() {
  kc GET "/${KC_REALM}"
  if [[ "${KC_STATUS}" == 404 ]]; then
    kc_expect POST "" "$(jq -n --arg r "${KC_REALM}" '{realm:$r, enabled:true, bruteForceProtected:true}')"
    kc_login # el token anterior no tiene permisos sobre el realm recién creado
  elif [[ "${KC_STATUS}" != 200 ]]; then
    die "No se pudo leer el realm ${KC_REALM} (error ${KC_STATUS})."
  fi
}

kc_setup_clients() {
  kc_ensure_client "${KC_WEB_CLIENT}" "$(jq -n --arg c "${KC_WEB_CLIENT}" \
    '{clientId:$c, name:"Registro Documental", publicClient:true, directAccessGrantsEnabled:true, standardFlowEnabled:false}')"
  kc_ensure_client "${KC_ADMIN_CLIENT}" "$(jq -n --arg c "${KC_ADMIN_CLIENT}" \
    '{clientId:$c, name:"Registro Documental - Administración", publicClient:false, serviceAccountsEnabled:true, directAccessGrantsEnabled:false, standardFlowEnabled:false}')"

  local admin_id management_id account_id roles
  admin_id="$(kc_client_id "${KC_ADMIN_CLIENT}")"
  management_id="$(kc_client_id realm-management)"
  kc_expect GET "/${KC_REALM}/clients/${admin_id}/service-account-user"
  account_id="$(jq -r .id <<<"${KC_BODY}")"
  kc_expect GET "/${KC_REALM}/clients/${management_id}/roles"
  roles="$(jq -c '[.[] | select(.name | IN("manage-users","view-users","query-users","query-groups","manage-realm","view-realm"))]' <<<"${KC_BODY}")"
  kc_expect POST "/${KC_REALM}/users/${account_id}/role-mappings/clients/${management_id}" "${roles}"

  kc_expect GET "/${KC_REALM}/clients/${admin_id}/client-secret"
  env_set "${ENV_FILE}" KEYCLOAK_ADMIN_CLIENT_SECRET "$(jq -r .value <<<"${KC_BODY}")"
  env_set "${ENV_FILE}" KEYCLOAK_CLIENT_ID "${KC_WEB_CLIENT}"
  env_set "${ENV_FILE}" KEYCLOAK_ADMIN_CLIENT_ID "${KC_ADMIN_CLIENT}"
}

kc_setup_roles_and_user() {
  local role user_id roles=() password
  for role in "${KC_APP_ROLES[@]}"; do
    kc_expect POST "/${KC_REALM}/roles" "$(jq -n --arg n "${role}" '{name:$n}')"
  done
  kc_expect GET "/${KC_REALM}/users?exact=true&username=${APP_USER}"
  user_id="$(jq -r '.[0].id // empty' <<<"${KC_BODY}")"
  if [[ -z "${user_id}" ]]; then
    password="Rd-$(openssl rand -hex 6)"
    kc_expect POST "/${KC_REALM}/users" "$(jq -n --arg u "${APP_USER}" --arg e "${APP_EMAIL}" --arg p "${password}" \
      '{username:$u, email:$e, firstName:"Administrador", lastName:"Sistema", enabled:true, emailVerified:true,
        credentials:[{type:"password", value:$p, temporary:false}]}')"
    # Se guarda ya, por si algo falla antes de mostrarla
    cfg_set APP_USER_PASSWORD "${password}"
    kc_expect GET "/${KC_REALM}/users?exact=true&username=${APP_USER}"
    user_id="$(jq -r '.[0].id' <<<"${KC_BODY}")"
  fi
  for role in registro_admin registro_reservado; do
    kc_expect GET "/${KC_REALM}/roles/${role}"
    roles+=("${KC_BODY}")
  done
  kc_expect POST "/${KC_REALM}/users/${user_id}/role-mappings/realm" "$(printf '%s\n' "${roles[@]}" | jq -sc .)"
}

configure_keycloak() {
  if [[ "${KC_AUTO}" == manual ]]; then
    curl -fsS -m 20 -o /dev/null "${KC_URL}/realms/${KC_REALM}/.well-known/openid-configuration" 2>>"${LOG_FILE}" ||
      die "No se encontró el realm ${KC_REALM} en ${KC_URL}."
    return 0
  fi
  say "  Configurando Keycloak..."
  kc_login
  kc_setup_realm
  kc_setup_clients
  kc_setup_roles_and_user
}
