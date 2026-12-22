#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "[api] Ejecutando migraciones pendientes de PostgreSQL..."
  bun /app/apps/api/scripts/migrate.mjs
fi

echo "[api] Iniciando NestJS en puerto ${PORT:-3000}..."
exec bun /app/apps/api/dist/main.js
