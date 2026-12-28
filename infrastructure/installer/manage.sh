# shellcheck shell=bash
# Menú de mantenimiento de un sistema ya instalado.

show_status() {
  app_compose ps -a --format '{{.Service}}: {{.Status}}'
  [[ "$(cfg ALFRESCO)" != local ]] || alfresco_compose ps -a --format '{{.Service}}: {{.Status}}'
  if health_check >>"${LOG_FILE}" 2>&1; then
    echo -e "\nEl sistema responde correctamente en $(app_url)"
  else
    echo -e "\nATENCIÓN: el sistema NO responde. Use «Reiniciar»; si sigue igual, genere el informe de soporte."
  fi
}

restart_all() {
  [[ "$(cfg ALFRESCO)" != local ]] || {
    run_step "Reiniciando Alfresco" alfresco_compose restart
    run_step "Esperando a Alfresco" wait_alfresco
  }
  run_step "Reiniciando el sistema" app_compose up -d --force-recreate --wait
}

# Nombre del disco donde Alfresco guarda los archivos
alfresco_volume() {
  docker inspect -f '{{range .Mounts}}{{if eq .Destination "/usr/local/tomcat/alf_data"}}{{.Name}}{{end}}{{end}}' \
    "$(alfresco_compose ps -a -q alfresco)"
}

do_backup() {
  local db_mode pg=registro-documental-postgres-prod skip=false alf_pg="" volume=""
  db_mode="$(cfg DB_MODE)"
  if [[ "$(cfg ALFRESCO)" == local ]]; then
    alf_pg="$(alfresco_compose ps -q postgres)"
    volume="$(alfresco_volume)"
    [[ -n "${alf_pg}" && -n "${volume}" ]] || die "Alfresco está detenido. Use «Reiniciar el sistema» y vuelva a respaldar."
  else
    skip=true
  fi
  [[ "${db_mode}" != alfresco ]] || pg="${alf_pg}"
  [[ "${db_mode}" != externa ]] || pg=""
  run_step "Creando el respaldo" env BACKUP_ROOT="${REPO_ROOT}/backups" SKIP_ALFRESCO="${skip}" \
    ALFRESCO_PG_CONTAINER="${alf_pg}" ALFRESCO_VOLUME="${volume}" APP_PG_CONTAINER="${pg}" bash infrastructure/scripts/backup-all.sh
  say "  Respaldo guardado en ${REPO_ROOT}/backups (cópielo también fuera de este equipo)."
}

# do_update [paquete.tar.gz]
do_update() {
  local package="${1:-}"
  do_backup
  if [[ -n "${package}" ]]; then
    [[ -r "${package}" ]] || die "No se encontró el paquete: ${package}"
    tar -tzf "${package}" | grep -xE '(\./)?instalar\.sh' >/dev/null || die "Ese archivo no es un paquete de actualización del sistema."
    run_step "Copiando la versión nueva" tar -xzf "${package}" --no-same-owner -C "${REPO_ROOT}"
  else
    [[ -d .git ]] || die "Para actualizar entregue el paquete:  sudo ./actualizar.sh /ruta/paquete.tar.gz"
    # En primer plano: git puede pedir usuario y token
    say "  Descargando la versión nueva..."
    sudo -u "${SUDO_USER:-$(id -un)}" git pull --ff-only ||
      die "No se pudo descargar. Revise internet, su usuario y su token de GitHub."
  fi
  # Continúa con los scripts recién actualizados
  exec bash "${REPO_ROOT}/instalar.sh" --aplicar
}

apply_update() {
  local args=()
  [[ "$(cfg ALFRESCO)" != local ]] || args+=(--alfresco)
  run_step "Instalando la versión nueva" bash infrastructure/scripts/deploy.sh ${args[@]+"${args[@]}"}
  say "  Actualización terminada."
}

# Informe sin contraseñas para enviar a soporte
support_report() {
  local out secrets key value
  out="${REPO_ROOT}/logs/informe-soporte-$(date +%Y%m%d_%H%M).txt"
  {
    date
    df -h "${REPO_ROOT}"
    free -h
    docker ps -a --format '{{.Names}}  {{.Status}}'
    app_compose logs --tail 100 --no-color
    tail -n 100 "${LOG_FILE}"
  } >"${out}" 2>&1 || true
  # Borra del informe cualquier clave que haya aparecido en los registros
  secrets="$(grep -E '^[A-Z_]*(PASSWORD|SECRET)[A-Z_]*=' "${ENV_FILE}" | cut -d= -f1)"
  for key in ${secrets}; do
    value="$(env_get "${ENV_FILE}" "${key}")"
    [[ ${#value} -ge 6 ]] || continue
    SECRET="${value}" awk '{ while (i = index($0, ENVIRON["SECRET"])) $0 = substr($0, 1, i - 1) "***" substr($0, i + length(ENVIRON["SECRET"])); print }' \
      "${out}" >"${out}.tmp" && mv "${out}.tmp" "${out}"
  done
  chmod 600 "${out}"
  say "  Informe creado: ${out}"
}

manage_menu() {
  local OPTION
  while true; do
    ui_menu OPTION "¿Qué desea hacer?" estado \
      estado "Ver si el sistema funciona" \
      reiniciar "Reiniciar el sistema" \
      respaldo "Hacer un respaldo" \
      actualizar "Actualizar a la versión nueva" \
      informe "Crear informe para soporte" \
      configurar "Cambiar la configuración (IP, dominio, Keycloak)" \
      salir "Salir"
    case "${OPTION}" in
      estado) ui_msg "$(show_status)" ;;
      reiniciar) restart_all ;;
      respaldo) do_backup ;;
      actualizar) do_update ;;
      informe) support_report ;;
      configurar) run_install ;;
      salir) return 0 ;;
    esac
    [[ -z "${RD_DESATENDIDO:-}${RD_OPTION:-}" ]] || return 0
    [[ "${OPTION}" == estado || "${OPTION}" == configurar ]] || read -r -p "Presione Enter para volver al menú... " _ || return 0
  done
}
