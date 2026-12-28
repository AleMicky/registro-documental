# shellcheck shell=bash
# Orden general de la instalación.

run_install() {
  ask_all
  check_resources "${ALFRESCO}"
  local ports=(80)
  [[ "${ACCESS}" != certificado && "${ACCESS}" != letsencrypt ]] || ports+=(443)
  [[ "${ALFRESCO}" != local ]] || ports+=(8080)
  check_ports "${ports[@]}"

  say ""
  say "Instalando. No cierre esta ventana."
  [[ "${DB_MODE}" != externa ]] || run_step "Probando la base de datos" test_external_db
  write_env
  configure_keycloak
  start_alfresco
  [[ "${DB_MODE}" != alfresco ]] || run_step "Creando la base de datos" create_db_in_alfresco
  setup_https
  run_step "Instalando la aplicación (puede tardar)" bash infrastructure/scripts/deploy.sh
  run_step "Comprobando que funcione" health_check
  cfg_set INSTALLED true
  final_message
  cfg_set APP_USER_PASSWORD ""
  cfg_set ALF_PENDING_PASSWORD ""
}

main() {
  cd "${REPO_ROOT}" || exit 1
  require_root
  init_workspace
  trap restore_owner EXIT
  install_tools
  ensure_docker

  case "${1:-}" in
    --actualizar) [[ "$(cfg INSTALLED)" == true ]] || die "Primero instale el sistema con sudo ./instalar.sh"
      do_update "${2:-}" ;;
    --aplicar) apply_update ;;
    "")
      if [[ "$(cfg INSTALLED)" == true ]]; then
        manage_menu
      else
        ui_msg "Bienvenido.\n\nEste asistente instala el sistema de Registro Documental.\nHará unas preguntas; si no sabe qué responder, presione Enter para aceptar la sugerencia.\n\nTenga a mano los datos de Keycloak."
        check_machine
        run_install
      fi
      ;;
    *) die "Opción desconocida: $1" ;;
  esac
}
