# shellcheck shell=bash
# Preparación y prueba de la base de datos según la opción elegida.

# Crea usuario y base propios dentro del PostgreSQL de Alfresco, sin tocar sus tablas
create_db_in_alfresco() {
  local admin db user pass
  admin="$(env_get "${ENV_FILE}" ALFRESCO_DB_USER)"
  admin="${admin:-alfresco}"
  db="$(env_get "${ENV_FILE}" DATABASE_NAME)"
  user="$(env_get "${ENV_FILE}" DATABASE_USER)"
  pass="$(env_get "${ENV_FILE}" DATABASE_PASSWORD)"
  alfresco_compose up -d --wait postgres
  alfresco_compose exec -T postgres psql -v ON_ERROR_STOP=1 -U "${admin}" -d postgres \
    -v db="${db:-registro_documental}" -v user="${user:-registro_app}" -v pass="${pass}" <<'SQL'
SELECT format('CREATE ROLE %I LOGIN', :'user')
 WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'user') \gexec
ALTER ROLE :"user" PASSWORD :'pass';
SELECT format('CREATE DATABASE %I OWNER %I', :'db', :'user')
 WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'db') \gexec
SQL
}

test_external_db() {
  local ssl=disable
  [[ "${DB_SSL}" == false ]] || ssl=require
  PGPASSWORD="${DB_PASS}" docker run --rm --add-host host.docker.internal:host-gateway \
    -e PGPASSWORD -e PGSSLMODE="${ssl}" -e PGCONNECT_TIMEOUT=10 postgres:17-alpine \
    psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -tAc 'select 1'
}
