# shellcheck shell=bash
# Arranque de Alfresco y cambio de su contraseña inicial.

ALF_API=/alfresco/api/-default-/public/alfresco/versions/1

# alf_status URL USUARIO CLAVE : código HTTP al identificarse
alf_status() {
  curl -s -m 20 -o /dev/null -w '%{http_code}' \
    -H @<(printf 'Authorization: Basic %s' "$(printf '%s:%s' "$2" "$3" | base64 -w0)") \
    "$1${ALF_API}/people/-me-" || true
}

wait_alfresco() {
  local i
  for ((i = 0; i < 180; i++)); do
    curl -fs -m 10 -o /dev/null "http://127.0.0.1:8080${ALF_API}/probes/-ready-" && return 0
    sleep 5
  done
  echo "Alfresco no respondió en 15 minutos"
  return 1
}

# La contraseña se guarda en .env recién cuando Alfresco la acepta
secure_alfresco_admin() {
  local url=http://127.0.0.1:8080 current new
  current="$(env_get "${ENV_FILE}" ALFRESCO_PASSWORD)"
  if ! is_placeholder "${current}" && [[ "$(alf_status "${url}" admin "${current}")" == 200 ]]; then
    return 0
  fi
  [[ "$(alf_status "${url}" admin admin)" == 200 ]] ||
    die "La contraseña de Alfresco no coincide con la del archivo .env. Escriba la correcta en ALFRESCO_PASSWORD."
  new="$(cfg ALF_PENDING_PASSWORD)"
  new="${new:-$(random_secret)}"
  cfg_set ALF_PENDING_PASSWORD "${new}"
  jq -n --arg p "${new}" '{password:$p, oldPassword:"admin"}' | curl -fsS -m 30 -o /dev/null -X PUT \
    -H 'Content-Type: application/json' -H "Authorization: Basic $(printf 'admin:admin' | base64)" \
    --data-binary @- "${url}${ALF_API}/people/admin" 2>>"${LOG_FILE}" ||
    die "No se pudo cambiar la contraseña inicial de Alfresco."
  env_set "${ENV_FILE}" ALFRESCO_PASSWORD "${new}"
}

start_alfresco() {
  if [[ "${ALFRESCO}" != local ]]; then
    [[ "$(alf_status "${ALF_URL%/}" "${ALF_USER}" "${ALF_PASS}")" == 200 ]] ||
      die "No se pudo entrar a Alfresco en ${ALF_URL}. Revise dirección, usuario y contraseña."
    return 0
  fi
  # OpenSearch necesita este ajuste del sistema
  if [[ "$(id -u)" -eq 0 && -d /etc/sysctl.d ]]; then
    echo 'vm.max_map_count=262144' >/etc/sysctl.d/99-registro-documental.conf
    sysctl -q -w vm.max_map_count=262144 >>"${LOG_FILE}" 2>&1 || true
  fi
  run_step "Descargando Alfresco (puede tardar mucho)" alfresco_compose up -d --build
  run_step "Esperando a que Alfresco arranque" wait_alfresco
  secure_alfresco_admin
}
